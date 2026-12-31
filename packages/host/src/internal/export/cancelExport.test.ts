import type { IAutoMovieExportError } from "@automovie/interface";
import assert from "node:assert/strict";
import { channel, type Channel } from "node:diagnostics_channel";
import * as fs from "node:fs/promises";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import * as nodeTimers from "node:timers";
import { setImmediate } from "node:timers/promises";
import { test } from "vitest";

import { run } from "../../commandLine/run";
import { withProcessAbort } from "../command/withProcessAbort";
import type { IExportCommandOutput } from "./IExportCommandOutput";
import { runExportCommand } from "./runExportCommand";

interface IInterruption {
  aborted: boolean;
  errors: Pick<IAutoMovieExportError, "kind">[];
}

test.each([["load", "SIGINT"], ["load", "SIGTERM"], ["resource", "SIGINT"], ["resource", "SIGTERM"]] as const)(
  "interrupts a pending production %s with %s and releases everything before late rejection",
  async (phase: "load" | "resource", name: "SIGINT" | "SIGTERM"): Promise<void> => {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-cancel-"));
    const events: string[] = [];
    const changes: Channel = channel("automovie.test.export.pending");
    const prior: ReturnType<typeof process.rawListeners> = process.rawListeners(name);
    const other: "SIGINT" | "SIGTERM" = name === "SIGINT" ? "SIGTERM" : "SIGINT";
    const terminations: number = process.listenerCount(other);
    let settle: (() => void) | undefined;
    let expired: boolean = false;
    let timer: NodeJS.Immediate | undefined;
    function observe(message: unknown): void {
      if (typeof message === "string") {
        events.push(message);
        return;
      }
      if (typeof message !== "function") return;
      settle = (): void => { message(); };
      events.push("waiting");
      // Invoke only the command's own one-shot listener. Do not signal the runner.
      const listeners: typeof prior = process.rawListeners(name).filter(
        (listener: (typeof prior)[number]): boolean => !prior.includes(listener),
      );
      // The abort must settle before the deferred producer gets its next turn.
      timer = nodeTimers.setImmediate((): void => {
        expired = true;
        settle?.();
      });
      if (listeners.length === 1) listeners[0]!.call(process, name);
    }
    try {
      await fs.cp(path.join(process.cwd(), "src/internal/test/export"), root, { recursive: true });
      await fs.writeFile(path.join(root, "entry.mjs"), [
        'import { channel } from "node:diagnostics_channel";',
        'const events = channel("automovie.test.export.pending");',
        'export { exportSource } from "./pendingSource";',
        'export { exportRequest } from "./exportRequest";',
        'const wait = () => new Promise((_, reject) => events.publish(() => reject(new Error("late"))));',
        phase === "load" ? "await wait();" : [
          'export function resolveExportResource(asset, signal) {',
          '  signal?.addEventListener("abort", () => events.publish("aborted"), { once: true });',
          '  return wait();',
          '}',
        ].join("\n"),
      ].join("\n"));
      changes.subscribe(observe);
      const result: IExportCommandOutput = await withProcessAbort(
        (signal: AbortSignal): Promise<IExportCommandOutput> =>
          runExportCommand(root, ["--module", "entry.mjs", "--out", "delivery"], signal),
      );
      assert.equal(result.exitCode, 1);
      const refusal: IInterruption = JSON.parse(result.line);
      assert.equal(refusal.aborted, true, result.line);
      assert.deepEqual(events, phase === "load" ? ["waiting"] : ["waiting", "aborted", "release"]);
      assert.equal(expired, false);
      clearImmediate(timer);
      assert.deepEqual(refusal.errors.map((issue: IInterruption["errors"][number]): string => issue.kind), ["cancelled"]);
      assert.doesNotMatch(result.line, /length or digest changed/iu);
      assert.deepEqual(process.rawListeners(name), prior);
      assert.equal(process.listenerCount(other), terminations);
      assert.throws((): void => { createRequire(path.join(root, "entry.mjs"))("./lossRequest"); },
        { code: "MODULE_NOT_FOUND" });
      settle?.();
      await setImmediate();
      await assert.rejects(fs.stat(path.join(root, "delivery")), { code: "ENOENT" });
      assert.ok((await fs.readdir(root)).every((name: string): boolean => !name.startsWith(".export-")));
      assert.equal(events.length, phase === "load" ? 1 : 3);
    } finally {
      clearImmediate(timer);
      settle?.();
      changes.unsubscribe(observe);
      await fs.rm(root, { recursive: true });
    }
  },
);

test.each(["SIGINT", "SIGTERM"] as const)(
  "lets a queued %s cancel the preview after synchronous acquisition",
  async (name: "SIGINT" | "SIGTERM"): Promise<void> => {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-acquire-"));
    const prior: ReturnType<typeof process.rawListeners> = process.rawListeners(name);
    const channelName: string = "automovie.test.export.acquire";
    const changes: Channel = channel(channelName);
    const events: string[] = [];
    function observe(message: unknown): void {
      if (message === "acquired") {
        events.push("acquired");
        const listeners: typeof prior = process.rawListeners(name).filter(
          (listener: (typeof prior)[number]): boolean => !prior.includes(listener),
        );
        if (listeners.length === 1) {
          events.push(name);
          listeners[0]!.call(process, name);
        }
      } else if (message === "release") events.push("release");
    }
    try {
      await fs.cp(path.join(process.cwd(), "src/internal/test/export"), root, { recursive: true });
      await fs.writeFile(path.join(root, "entry.mjs"), [
        'import { channel } from "node:diagnostics_channel";',
        'import * as exportSourceModule from "./exportSource";',
        'export { exportRequest } from "./exportRequest";',
        'const events = channel("automovie.test.export.acquire");',
        'export const exportSource = { acquire(request) {',
        '  const generation = exportSourceModule.exportSource.acquire(request);',
        '  setImmediate(() => events.publish("acquired"));',
        '  return { ...generation, release() { events.publish("release"); generation.release(); } };',
        '} };',
      ].join("\n"));
      changes.subscribe(observe);
      const status: number = await run(["node", "automovie", "export", "--module", "entry.mjs", "--preview"], root, root);
      await setImmediate();
      assert.equal(status, 1);
      assert.deepEqual(events, ["acquired", name, "release"]);
      assert.deepEqual(process.rawListeners(name), prior);
    } finally {
      changes.unsubscribe(observe);
      await fs.rm(root, { recursive: true });
    }
  },
);
