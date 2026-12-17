import type {
  IAutoMovieMotionBinding,
  IAutoMovieMotionCall,
  IAutoMovieMotionCommand,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { compileMotionProgram } from "../compileMotionProgram";
import type { IMotionTraceEvent } from "../trace/IMotionTraceEvent";

/** A small exact integer expression, varying the operator and its right operand. */
function expression(bits: readonly number[]): IAutoMovieMotionDefinition {
  const commands: IAutoMovieMotionCommand[] = [{ type: "read", input: "x", source: "seed" }];
  for (const byte of bits) commands.push({
    type: "compute", source: "step", operator: byte % 2 === 0 ? "add" : "multiply",
    left: { type: "slot", slot: commands.length - 1 },
    right: { type: "value", value: (byte % 3) + 1 },
  });
  return { name: "expression", parameters: [{ type: "scalar", name: "x" }], commands, outputs: [commands.length - 1] };
}

function repeated(bits: readonly number[], count: number, shared: boolean, limit?: number): IAutoMovieMotionDefinition {
  const leaf: IAutoMovieMotionDefinition = expression(bits);
  function use(definition: IAutoMovieMotionDefinition): IAutoMovieMotionCall {
    return {
      type: "call", source: "read", definition, port: 0,
      bindings: [{ type: "slot", slot: 0, target: "x" }],
    };
  }
  let body: IAutoMovieMotionDefinition = {
    name: "pair", parameters: leaf.parameters,
    commands: [
      { type: "read", input: "x", source: "term" },
      use(leaf), use(shared ? leaf : expression(bits)),
    ],
    outputs: [1, 2],
  };
  if (limit !== undefined) body = {
    ...body, commands: [...body.commands, {
      type: "check", source: "limit", minimum: 1, maximum: limit, input: { type: "slot", slot: 0 },
    }],
  };
  for (let i: number = 0; i < 2; ++i)
    body = {
      name: "group", parameters: body.parameters, outputs: [0],
      commands: [{
        type: "repeat", count: { type: "value", value: count }, source: "repeat",
        body: { type: "call", source: "expand", definition: body,
          bindings: [{ type: "input", source: "x", target: "x" }] },
      }],
    };
  return body;
}

/**
 * Each nested iteration observes one live value and publishes two occurrences.
 * Reconstructing the second definition isolates sharing by definition identity.
 */
test("nested repeats retain a fresh live seed per iteration and both uses of a shared child", (): void => {
  for (const [width, bits] of [[1, [2]], [3, [7, 4, 2]], [8, [5, 8, 1, 7]]] as const) {
    // Independent affine forms for each expression. Each leaf publishes
    // its live input after the indicated multiplication and translation.
    const expected: number[] = [];
    for (let index: number = 1; index <= width * width; ++index) {
      const value: number = width === 1 ? index + 3 : width === 3 ? 2 * index + 5 : 12 * index + 12;
      expected.push(value, value);
    }
    for (const shared of [true, false]) {
      const root: IAutoMovieMotionDefinition = repeated(bits, width, shared);
      let hits: number = 0;
      const compiled: ReturnType<typeof compileMotionProgram> = compileMotionProgram(
        { roots: [root] }, (event: IMotionTraceEvent): void => {
          if (event.type === "shared") ++hits;
        },
      );
      assert.ok(compiled.success);
      let reads: number = 0;
      const input: IAutoMovieMotionBinding = {
        name: "x", type: "scalar", get value(): number { return ++reads; },
      };
      const result: ReturnType<IAutoMovieMotionPlan["bind"]> = compiled.value.bind([input]);
      assert.ok(result.success);
      assert.equal(result.value.length, expected.length);
      assert.equal(reads, width * width);
      assert.equal(hits, shared ? width * width : 0);
      for (const [index, output] of result.value.entries()) {
        assert.ok(output.type === "scalar" && Object.is(output.value, expected[index]));
        const pair: number = Math.floor(index / 2);
        assert.deepEqual(output.occurrence.iterations, [Math.floor(pair / width), pair % width]);
      }
    }
  }
});

test("a later rejected iteration stops before observing the following live seed", (): void => {
  const tree: IAutoMovieMotionDefinition = repeated([2], 3, true, 3);
  const compiled: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [tree] });
  assert.ok(compiled.success);
  let reads: number = 0;
  const failed: ReturnType<IAutoMovieMotionPlan["bind"]> = compiled.value.bind([{
    type: "scalar", name: "x", get value(): number { return ++reads; },
  }]);
  assert.ok(!failed.success);
  assert.equal(reads, 4);
  assert.equal(failed.errors[0]!.origin, "limit");
  assert.deepEqual(failed.errors[0]!.occurrence?.iterations, [1, 0]);
});
