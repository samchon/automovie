import type {
  IAutoMovieExportResource,
  IAutoMovieExportSource,
} from "@automovie/interface";
import assert from "node:assert/strict";
import path from "node:path";
import { test } from "vitest";

import { readExportSource } from "./readExportSource";

test("a pre-aborted load never touches an unresolved entry or starts a resource", async (): Promise<void> => {
  const reason: Error = new Error("stop before source acquisition");
  const signal: AbortSignal = AbortSignal.abort(reason);
  await assert.rejects(readExportSource(process.cwd(), "missing-entry.ts", signal),
    (failure: unknown): boolean => failure === reason);
  const module: Awaited<ReturnType<typeof readExportSource>> =
    await readExportSource(process.cwd(), "src/internal/test/export/index.ts");
  assert.ok("exportSource" in module && module.resolveExportResource);
  let reads: number = 0;
  await assert.rejects(module.resolveExportResource({
    get id(): string { ++reads; return "box"; },
    mimeType: "text/plain", bytes: 3, distributable: true,
    digest: "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  }, signal), (failure: unknown): boolean => failure === reason);
  assert.equal(reads, 0);
});

test("loads named production bindings and defers project-local resource imports", async (): Promise<void> => {
  const source: Awaited<ReturnType<typeof readExportSource>> =
    await readExportSource(process.cwd(), "src/internal/test/export/index.ts");
  assert.ok("exportSource" in source);
  const {exportRequest, exportSource, resolveExportResource }: typeof source = source;
  assert.ok(exportRequest && resolveExportResource);
  assert.equal(exportSource.acquire({ ...exportRequest, revision: "other" }), null);
  const first: IAutoMovieExportSource.IGeneration | null = exportSource.acquire(exportRequest);
  const second: IAutoMovieExportSource.IGeneration | null = exportSource.acquire(exportRequest);
  assert.ok(first && second);
  try {
    assert.notEqual(first.models[0], second.models[0]);
    assert.notEqual(first.models[0]!.parts[0], second.models[0]!.parts[0]);
    assert.equal(second.models[0]!.id, "box");
    const asset: IAutoMovieExportResource = {
      id: "box", mimeType: "text/plain", bytes: 3, distributable: true,
      digest: "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    };
    assert.equal(await resolveExportResource({ ...asset, id: "unknown" }), null);
    assert.equal(new TextDecoder().decode((await resolveExportResource(asset))!), "abc");
  } finally {
    first.release();
    second.release();
  }
});

test("refuses escaped and ambiguous entry paths before trying to import them", async (): Promise<void> => {
  for (const entry of [
    "../outside.ts", "src/../other.ts", "file:///entry.ts", "types.d.ts",
    "source.json", path.resolve("entry.ts"),
  ])
    await assert.rejects(readExportSource(process.cwd(), entry), /production-relative/u);
  await assert.rejects(
    readExportSource(process.cwd(), "src/internal/test/export/exportRequest.ts"),
    /exportSource/u,
  );
});
