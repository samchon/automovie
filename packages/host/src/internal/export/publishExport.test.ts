import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import type { IAutoMovieExportFile } from "@automovie/interface";
import { describe, test } from "vitest";

import { publishExport } from "./publishExport";
import { readExportCommand } from "./readExportCommand";

function file(name: string, value: number): IAutoMovieExportFile {
  return { name, bytes: Uint8Array.of(value), mimeType: "application/octet-stream" };
}

describe("export destination transaction", (): void => {
  test("before touching the destination rejects ambiguous modes, sizes and nonportable names", (): void => {
    for (const args of [
      ["--out", "new", "--preview"], ["--preview", "--preview"], ["--preview", "--report", "name.json"],
      ["--out", "new", "--report", "Timeline.JSON"], ["--out", "new", "--report", "../other.json"],
      ["--out", "new", "--format", "gltB"], ["--preview", "--maximum-bytes", "9007199254740992"],
      ["--preview", "--maximum-bytes", "1e2"], ["--preview", "--strict", "--strict"],
      ...["", "../outside", ".", "name.", "a//b", "AUX.txt", "com1", "c:drive", "a%2fb", "a#b",
        "c/../d", "foo/bar. ", "dir\\nul"].map((name: string): string[] => ["--out", name]),
    ]) assert.throws((): void => { readExportCommand(["--module", "production.ts", ...args]); });
  });

  test("concurrent deliveries expose one complete tree with the original bytes and deny overwrite", async (): Promise<void> => {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-export-"));
    try {
      const out: string = "장면 1";
      const signal: AbortSignal = new AbortController().signal;
      const attempts: PromiseSettledResult<void>[] = await Promise.allSettled([1, 2].map(
        (id: number): Promise<void> => publishExport(root, out, [
          file("shot-1/scene.gltf", id), file("shot-1/scene.bin", id + 10), file("timeline.json", id + 20),
        ], signal),
      ));
      assert.deepEqual(new Set(attempts.map((item: PromiseSettledResult<void>): string => item.status)),
        new Set(["fulfilled", "rejected"]));
      const winner: number = attempts[0]!.status === "fulfilled" ? 1 : 2;
      await assert.rejects(publishExport(root, out, [file("new", 9)], signal), /already exists/u);
      assert.deepEqual(await fs.readdir(root), [out]);
      await fs.rename(path.join(root, out), path.join(root, "moved"));
      for (const [name, expected] of [["shot-1/scene.gltf", winner], ["shot-1/scene.bin", winner + 10],
        ["timeline.json", winner + 20]] as const)
        assert.deepEqual(await fs.readFile(path.join(root, "moved", name)), Buffer.from([expected]));
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });

  test("pre-aborted publication does not enumerate file paths or read payloads", async (): Promise<void> => {
    let visits: number = 0;
    const entry: IAutoMovieExportFile = {
      get name(): string { ++visits; return "scene.bin"; },
      mimeType: "application/octet-stream",
      get bytes(): Uint8Array<ArrayBuffer> { ++visits; return Uint8Array.of(42); },
    };
    const reason: Error = new Error("cancel before staging");
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-export-"));
    try {
      await assert.rejects(publishExport(root, "never-created", [entry], AbortSignal.abort(reason)),
        (failure: unknown): boolean => failure === reason);
      assert.equal(visits, 0);
      assert.deepEqual(await fs.readdir(root), []);
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });

  test("cancellation after a complete first file removes only the private stage", async (): Promise<void> => {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-export-"));
    try {
      await fs.writeFile(path.join(root, "untouched"), "original");
      const controller: AbortController = new AbortController();
      const second: IAutoMovieExportFile = {
        name: "scene.bin", mimeType: "application/octet-stream",
        get bytes(): Uint8Array<ArrayBuffer> {
          const stages: string[] = readdirSync(root).filter((name: string): boolean => name !== "untouched");
          assert.equal(stages.length, 1);
          assert.notEqual(stages[0], "delivery");
          assert.deepEqual(readFileSync(path.join(root, stages[0]!, "scene.gltf")), Buffer.from([10]));
          controller.abort();
          return Uint8Array.of(20);
        },
      };
      await assert.rejects(publishExport(root, "delivery", [file("scene.gltf", 10), second], controller.signal),
        { name: "AbortError" });
      assert.ok(controller.signal.aborted);
      assert.deepEqual(await fs.readdir(root), ["untouched"]);
      assert.equal(await fs.readFile(path.join(root, "untouched"), "utf8"), "original");
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });

  test("refuses linked parents, case and normalization collisions and aborted publication", async (): Promise<void> => {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-export-"));
    try {
      const parent: string = path.join(root, "destination");
      const link: string = path.join(root, "redirect");
      await fs.mkdir(parent);
      await fs.symlink(parent, link, "junction");
      try {
        const signal: AbortSignal = new AbortController().signal;
        await assert.rejects(publishExport(root, "redirect/new", [file("scene.glb", 0)], signal), /linked/u);
        for (const names of [["a", "A"], ["e\u0301", "\u00e9"], ["a/b", "a"], ["a", "a/b"], ["../a"]])
          await assert.rejects(publishExport(root, "destination/new", names.map(file), signal));
        await assert.rejects(publishExport(root, "destination/new", [file("scene.glb", 1)], AbortSignal.abort()));
        assert.deepEqual(await fs.readdir(parent), []);
      } finally {
        await fs.unlink(link);
      }
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });
});
