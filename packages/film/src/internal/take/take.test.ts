import type { IAutoMovieCompilerQueryContext, IAutoMovieMotionTake, IAutoMovieSequence, IAutoMovieSequenceShot } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISourceRange } from "../edit-clock/ISourceRange";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { layoutEdit } from "../edit-clock/layoutEdit";
import { readTake } from "./readTake";
import { resolveAnchor } from "./resolveAnchor";

test("retains the versioned artifact and refuses duplicate or escaping identities", (): void => {
  const take: IAutoMovieMotionTake = {
    version: 1, production: "p", take: "a", replay: "authored", source: { module: "scene.ts", export: "scene" },
    provenance: { files: [{ path: "scene.ts", sha256: "1".repeat(64) }], providers: [], seeds: [] },
    anchor: { entry: 0, sequence: "s", shot: "a", side: "after", sourceSeconds: 0, outputSeconds: 0 },
  };
  const encode = (value: unknown): Uint8Array => new TextEncoder().encode(JSON.stringify(value));
  assert.deepEqual(readTake(encode(take)).value, take);
  assert.equal(readTake(new Uint8Array([255])).success, false);
  assert.equal(readTake(encode({ ...take, version: 2 })).success, false);
  assert.equal(readTake(encode({ ...take, source: { ...take.source, module: "../scene.ts" } })).success, false);
  assert.equal(readTake(encode({ ...take, provenance: { ...take.provenance,
    files: [...take.provenance.files, ...take.provenance.files] } })).success, false);
});

test("distinguishes a repeated shot's cut limits and absolute performance origin", (): void => {
  const play: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequenceShot> = { type: "play", id: "a",
    shot: { type: "reference", target: "shot", id: "same" }, transition: null, trim: null, playbackRate: 2 };
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    type: "sequence", name: null, id: "s", entries: [play, { ...play, id: "b" }], rate: { numerator: 24, denominator: 1 },
  };
  const source: ISourceRange = { start: exactSeconds(4), end: exactSeconds(6), events: [] };
  const edit: ReturnType<typeof layoutEdit> = layoutEdit(sequence, new Map([["a", source], ["b", source]]));
  assert.ok(edit.success);
  assert.equal(resolveAnchor(edit.value, undefined, 1).success, false);
  assert.equal(resolveAnchor(edit.value, undefined, 1, "before").value?.filmSecond, 6);
  assert.equal(resolveAnchor(edit.value, undefined, 1, "after").value?.saved.entry, 1);
  assert.equal(resolveAnchor(edit.value, "b", 1.5).value?.saved.sourceSeconds, 1);
  assert.equal(resolveAnchor(edit.value, 0, 1.5).success, false);
  // Inside a play both sides are one, so the side before is read as after and told.
  const inside: ReturnType<typeof resolveAnchor> = resolveAnchor(edit.value, "b", 1.5, "before");
  assert.deepEqual(inside.value, resolveAnchor(edit.value, "b", 1.5, "after").value);
  assert.deepEqual(inside.warnings?.map(({ segments }) => segments), [["side"]]);
  assert.equal(resolveAnchor(edit.value, undefined, 1, "before").warnings, undefined);
});
