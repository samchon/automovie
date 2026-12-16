import type {
  IAutoMovieMotionProgram,
  IAutoMovieMotionCommand,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionProgramError,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { snapshotMotionProgram } from "./snapshotMotionProgram";

test("a copied recursive definition preserves identity and detaches the caller's arrays", (): void => {
  const commands: IAutoMovieMotionCommand[] = [];
  const root: IAutoMovieMotionDefinition = { name: "self", parameters: [], commands, outputs: [] };
  commands.push({ type: "call", source: "loop", bindings: [], definition: root });
  const errors: IAutoMovieMotionProgramError[] = [];
  const { roots }: IAutoMovieMotionProgram = snapshotMotionProgram({ roots: [root, root] }, errors, new Set());
  commands.length = 0;
  assert.deepEqual(errors, []);
  assert.notEqual(roots[0], root);
  assert.equal(roots[1], roots[0]);
  const loop: IAutoMovieMotionCommand = roots[0]!.commands[0]!;
  assert.equal(loop.type, "call");
  assert.equal(loop.definition, roots[0]);
});

test("one missing run and one accessor mark both alias owners while a sibling stays inspectable", (): void => {
  const commands: IAutoMovieMotionCommand[] = new Array<IAutoMovieMotionCommand>(100_000_000);
  commands[99_999_999] = {
    type: "read", source: "live",
    get input(): never { throw new Error("Declaration accessors must never run"); },
  };
  const damaged: IAutoMovieMotionDefinition = { name: "damaged", parameters: [], commands, outputs: [] };
  const independent: IAutoMovieMotionDefinition = { name: "sibling", parameters: [], commands: [], outputs: [9] };
  const errors: IAutoMovieMotionProgramError[] = [];
  const incomplete: Set<object> = new Set();
  const { roots }: IAutoMovieMotionProgram = snapshotMotionProgram({
    roots: [damaged, { ...damaged, name: "other" }, independent],
  }, errors, incomplete);
  assert.deepEqual(errors.map((error: IAutoMovieMotionProgramError): string => error.path), [
    "roots[0].commands[0]", "roots[0].commands[99999999].input",
  ]);
  assert.equal(errors[0]!.value, 99_999_998);
  assert.ok(incomplete.has(roots[0]!));
  assert.ok(incomplete.has(roots[1]!));
  assert.ok(!incomplete.has(roots[2]!));
});
