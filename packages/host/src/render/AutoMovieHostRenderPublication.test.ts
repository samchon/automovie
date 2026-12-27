import type { IAutoMovieDrawnFilmCameras } from "@automovie/interface";
import assert from "node:assert/strict";
import fs from "node:fs";
import promises from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as path from "node:path";
import { afterEach, beforeEach, test, vi } from "vitest";

import { createRenderDeliveryHost } from "../internal/test/cli/createRenderDeliveryHost";
import { AutoMovieHostRender } from "./AutoMovieHostRender";

// A NUL keeps even an unmocked call from reaching a real output.
const root: string = path.resolve("production\0");
const out: string = path.join(root, "out");
const film: string = path.join(out, "film.mp4");
const report: string = path.join(out, "render-report.json");
const failed: string = path.join(out, "render-report.failed.json");
const controls: string = path.join(out, "controls");
const record: string = path.join(controls, "record.json");
const note: string = path.join(out, "note.txt");
const staging: string = path.join(out, ".render-1");
const backup: string = path.join(staging, "previous-film.mp4");
const guides: string = path.join(staging, "previous-controls");
const candidate: string = path.join(staging, "film.mp4");

const files: Map<string, Buffer> = new Map();
const versions: Map<string, bigint> = new Map();
const faults: Map<string, Error> = new Map();
const events: string[] = [];
let serial: number;
let nextVersion: bigint;
let competing: boolean;
beforeEach(() => {
  files.clear();
  versions.clear();
  faults.clear();
  events.length = 0;
  serial = 0;
  nextVersion = 1n;
  competing = false;
  for (const [key, text] of [
    [film, "former film"],
    [report, "former report"],
    [record, "former controls"],
    [note, "unrelated"],
  ] as const) {
    files.set(key, Buffer.from(text));
    versions.set(key, nextVersion++);
  }
});

function entries(folder: string): string[] {
  return [...files.keys()].filter(
    (key: string): boolean => key === folder || key.startsWith(folder + path.sep),
  );
}

function visit(action: string): void {
  events.push(action);
  const fault: Error | undefined = faults.get(action);
  if (fault !== undefined) throw fault;
}

function absent(): never {
  throw Object.assign(new Error("Missing file"), { code: "ENOENT" });
}

/** The operations on files that a render uses, over the files in memory. */
const memory = {
  mkdir: async () => undefined,
  mkdtemp: async (prefix: string) => prefix + ++serial,
  realpath: async (target: string) => path.normalize(target),
  lstat: async (target: string) => {
    const normalized: string = path.normalize(target);
    const data: Buffer | undefined = files.get(normalized);
    if (data !== undefined) {
      const version: bigint = versions.get(normalized) ?? 1n;
      return {
        isSymbolicLink: () => false,
        isDirectory: () => false,
        isFile: () => true,
        dev: 1n,
        ino: version,
        size: BigInt(data.length),
        mtimeNs: version,
        ctimeNs: version,
      };
    }
    if (
      normalized === root ||
      normalized === out ||
      entries(normalized).length > 0
    ) {
      const dirId: bigint =
        normalized === root ? 100n : normalized === out ? 101n : 102n;
      return {
        isSymbolicLink: () => false,
        isDirectory: () => true,
        isFile: () => false,
        dev: 1n,
        ino: dirId,
        size: 0n,
        mtimeNs: 0n,
        ctimeNs: 0n,
      };
    }
    absent();
  },
  writeFile: async (file: string, value: string | Uint8Array) => {
    const normalized: string = path.normalize(file);
    files.set(normalized, Buffer.from(value));
    versions.set(normalized, nextVersion++);
  },
  stat: async (file: string) =>
    files.has(file) ? { isFile: () => true } : absent(),
  open: async (file: string) => {
    const data: Buffer = files.get(file) ?? absent();
    return {
      stat: async () => ({ size: data.length }),
      read: async (buf: Buffer, start: number, size: number, at: number) => ({
        bytesRead: data.copy(buf, start, at, at + size),
      }),
      close: async () => undefined,
    };
  },
  rename: async (from: string, to: string) => {
    const moved: string[] = entries(from);
    if (moved.length === 0) absent();
    if (competing && from === candidate) {
      files.set(to, Buffer.from("competing"));
      versions.set(to, nextVersion++);
    }
    visit(from + " -> " + to);
    if (to === controls && entries(to).length !== 0) throw new Error("Occupied");
    for (const key of moved) {
      const nextKey: string = to + key.slice(from.length);
      files.set(nextKey, files.get(key)!);
      versions.set(nextKey, versions.get(key) ?? nextVersion++);
      files.delete(key);
      versions.delete(key);
    }
  },
  rm: async (folder: string) => {
    visit("remove " + folder);
    for (const key of entries(folder)) {
      files.delete(key);
      versions.delete(key);
    }
  },
  unlink: async (ticket: string) => {
    visit("release " + ticket);
    versions.delete(ticket);
    if (!files.delete(ticket)) absent();
  },
  rmdir: async (folder: string) => {
    if (entries(folder).length !== 0)
      throw Object.assign(new Error("Occupied"), { code: "ENOTEMPTY" });
  },
};

beforeEach(() => {
  vi.spyOn(fs, "createReadStream")
    .mockImplementation(((file: string): Buffer[] => [files.get(file) ?? absent()]) as never);
  for (const [name, operation] of Object.entries(memory))
    vi.spyOn(promises, name as keyof typeof memory).mockImplementation(operation as never);
  syncBuiltinESMExports();
});

afterEach(() => {
  vi.restoreAllMocks();
  syncBuiltinESMExports();
});

const camera: IAutoMovieDrawnFilmCameras.ISource = {
  entry: null,
  shot: null,
  time: 0,
  projection: {
    width: 2,
    height: 2,
    worldToView: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    viewToClip: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1.02, -1, 0, 0, -2.02, 0],
    layers: 1,
  },
};

async function render(
  watch: Pick<AutoMovieHostRender.IRenderVideoInput, "signal" | "observe"> = {},
) {
  const host = createRenderDeliveryHost(root);
  const input: AutoMovieHostRender.IRenderVideoInput = {
    ...host.input,
    ...watch,
    passes: ["depth"],
    host: {
      ...host.input.host,
      async session(props) {
        const session = await host.input.host.session(props);
        return {
          ...session,
          frame: async (_seconds, passes) => {
            // The interruption closes the browser under the page that draws.
            if (watch.signal?.aborted === true)
              throw new Error("Target page, context or browser has been closed");
            return passes.map((pass: string) => ({
              pass,
              ...(pass === "beauty"
                ? { filmCameras: { shown: camera, layers: [{ ...camera, weight: 1 }] } }
                : {}),
              picture: {
                width: 2,
                height: 2,
                pixels: new Uint8ClampedArray(16).fill(255),
              },
            }));
          },
        };
      },
    },
  };
  const result = await AutoMovieHostRender.renderVideo(input, host.run);
  assert.equal(host.state.sessionsClosed, 1);
  assert.equal(files.get(note)?.toString(), "unrelated");
  assert.equal(entries(host.reservation).length, 0);
  assert.ok(events.at(-1)?.startsWith("release " + host.reservation + path.sep));
  return result;
}

function refuse(from: string, to: string, reason: string): Error {
  const failure: Error = new Error(reason);
  faults.set(from + " -> " + to, failure);
  return failure;
}

function refuseReport(): Error {
  return refuse(path.join(staging, "render-report.json"), report, "Report refused");
}

for (const stranded of ["film", "controls", "both"]) {
  test("retains each original after failed restoration of " + stranded, async () => {
    const primary: Error = refuseReport();
    const causes: Error[] = [primary];
    if (stranded !== "controls")
      causes.push(refuse(backup, film, "Film restore refused"));
    if (stranded !== "film")
      causes.push(refuse(guides, controls, "Guide restore refused"));
    const failure = await render();
    assert.ok(!failure.success);
    const previous: string = stranded === "controls" ? film : backup;
    const folder: string = stranded === "film" ? controls : guides;
    assert.equal(files.get(previous)?.toString(), "former film");
    assert.equal(files.get(path.join(folder, "record.json"))?.toString(), "former controls");
    assert.equal(files.get(report)?.toString(), "former report");
    assert.equal(failure.value?.report, failed);
    const error: unknown = failure.errors[0]!.value;
    assert.ok(error instanceof AggregateError);
    assert.equal(error.cause, primary);
    assert.equal(error.errors.length, causes.length);
    for (const [i, cause] of causes.entries()) {
      assert.equal(error.errors[i], cause);
      assert.ok(failure.errors[0]!.reason.includes(cause.message));
    }
    const message: string = JSON.parse(files.get(failed)!.toString()).failure.message;
    assert.equal(message, failure.errors[0]!.reason);
    for (const file of [previous, folder])
      if (file.startsWith(staging)) assert.ok(message.includes(file));
    assert.equal(files.has(film), stranded === "controls");
    assert.equal(files.has(record), stranded === "film");
    const kept: string[] = entries(staging);
    assert.equal(kept.length, causes.length - 1);

    faults.clear();
    const retry = await render();
    assert.ok(retry.success);
    assert.deepEqual(entries(staging), kept);
    assert.equal(files.has(failed), false);
    assert.equal(JSON.parse(files.get(report)!.toString()).status, "published");
    assert.equal(JSON.parse(files.get(record)!.toString()).filmSha256,
      JSON.parse(files.get(report)!.toString()).source.sha256);
  });
}

for (const [stage, phase] of [["draw-frame", "draw"], ["publish", "publish"]] as const)
  test(`an interruption at ${stage} keeps the former delivery and is named in a report of its own`, async () => {
    const controller: AbortController = new AbortController();
    const failure = await render({
      signal: controller.signal,
      observe(activity): void {
        if (activity.type === "requested" && activity.stage === stage && !controller.signal.aborted)
          controller.abort(new Error("Interrupted by SIGINT."));
      },
    });
    assert.ok(!failure.success);
    assert.equal(failure.errors[0]!.reason, "Interrupted by SIGINT.");
    assert.equal(failure.value?.report, failed);
    const written = JSON.parse(files.get(failed)!.toString());
    assert.equal(written.status, "failed");
    assert.equal(written.failure.phase, phase);
    assert.equal(written.failure.message, "Interrupted by SIGINT.");
    assert.equal(files.get(film)?.toString(), "former film");
    assert.equal(files.get(report)?.toString(), "former report");
    assert.equal(files.get(record)?.toString(), "former controls");
    assert.deepEqual(entries(staging), []);
  });

test("protects an earlier report when installing and restoring the film both fail", async () => {
  refuse(candidate, film, "Install refused");
  refuse(backup, film, "Restore refused");
  const failure = await render();
  assert.ok(!failure.success);
  assert.equal(failure.value?.report, failed);
  assert.deepEqual(entries(staging), [backup]);
  assert.equal(files.get(backup)?.toString(), "former film");
  assert.equal(files.get(report)?.toString(), "former report");
  assert.equal(files.get(record)?.toString(), "former controls");
});

test("leaves a competing film alone if installation never succeeded", async () => {
  files.delete(film);
  competing = true;
  const primary: Error = refuse(candidate, film, "Destination changed");
  const failure = await render();
  assert.ok(!failure.success);
  assert.equal(failure.errors[0]!.value, primary);
  assert.equal(files.get(film)?.toString(), "competing");
  assert.equal(files.get(record)?.toString(), "former controls");
  assert.deepEqual(entries(staging), []);
});

test("preserves independent recovery and cleanup errors through release", async () => {
  const primary: Error = refuseReport();
  const restore: Error = refuse(guides, controls, "Guide restore refused");
  const secondary: Error = refuse(path.join(staging, "render-report.json"), failed, "Diagnostic refused");
  const cleanup: Error = new Error("Scratch refused");
  faults.set("remove " + path.join(root, ".cache", "render", "frames-2"), cleanup);
  const failure = await render();
  assert.ok(!failure.success);
  assert.equal(failure.value, null);
  assert.equal(files.get(film)?.toString(), "former film");
  assert.equal(files.get(path.join(guides, "record.json"))?.toString(), "former controls");
  const value: unknown = failure.errors[0]!.value;
  assert.ok(value instanceof AggregateError);
  assert.equal(value.cause, primary);
  assert.equal(value.errors[1], restore);
  const findings: unknown = failure.errors[1]!.value;
  assert.ok(findings instanceof AggregateError);
  assert.equal(findings.cause, value);
  assert.equal(findings.errors[1], secondary);
  assert.ok(failure.errors[1]!.reason.includes(secondary.message));
  assert.equal(failure.errors[2]!.value, cleanup);
});
