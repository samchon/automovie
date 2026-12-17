import type {
  IAutoMovieMotionProgramError,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../index";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import type { IHumanCompositionSignature } from "./IHumanCompositionSignature";
import { lowerHumanComposition } from "./lowerHumanComposition";

test("policy structure is read once while publication owns fresh rows and live overrides", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({});
  let scans: number = 0;
  const cuts: IAutoMovieMotionHumanPreparedCuts = new Proxy<IAutoMovieMotionHumanPreparedCuts>({
    any: [{ kind: "inertialize", entry: 0, window: { start: 0, end: 1 } }],
  }, {
    ownKeys(target): (string | symbol)[] {
      ++scans;
      return Reflect.ownKeys(target);
    },
  });
  const { prepare } = lowerHumanComposition({
    type: "human", timing: { type: "summary", index: 0 },
    base: { type: "prepared", index: 0 }, parts: [],
    policy: { interrupts: cuts, accepts: cuts },
  });
  const summaries = [{ end: 1, events: (): [] => [] }];
  const live: IAutoMovieMotionHumanPreparedCuts = {};
  let reads: number = 0;
  for (const override of [undefined, live, undefined]) {
    const result = prepare(context, {
      summaries, parts: [base],
      get interrupts(): IAutoMovieMotionHumanPreparedCuts | undefined {
        ++reads;
        return override;
      },
    });
    assert.ok(result.success);
    const { interrupts, accepts } = result.value;
    assert.equal(interrupts, override ?? accepts);
    assert.ok(accepts?.any);
    assert.equal(accepts.any[0]!.entry, 0);
    Reflect.set(accepts.any[0]!, "entry", 3);
  }
  assert.equal(reads, 3);
  assert.equal(scans, 1);
});

test("a layered input depends on its selected aliases and follows the last observable producer", (): void => {
  const plan: ReturnType<typeof lowerHumanComposition> = lowerHumanComposition({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [
      { type: "prepared", index: 1 },
      { type: "slot", slot: 1 },
      { type: "input", operation: "gripOn", index: 0, over: [0, 2] },
    ],
    policy: {},
  });
  const signatures: readonly IHumanCompositionSignature[] = plan.signatures;
  assert.equal(plan.signatures, signatures);
  const grip: IHumanCompositionSignature | undefined = signatures.find(({ type }: IHumanCompositionSignature): boolean => type === "gripOn");
  assert.ok(grip && grip.guard === "over");
  assert.deepEqual(grip.operands.map((slot: number): IHumanCompositionSignature["type"] | undefined => signatures[slot]?.type), ["clock", "entered", "slot"]);
  assert.equal(signatures[grip.previous!]!.type, "prepared");
  assert.equal(signatures.at(-1)?.previous, signatures.indexOf(grip));
});

test("direct and nested occurrences bind one human declaration to their own live inputs", async (): Promise<void> => {
  const law: IAutoMovieMotionHumanComposition<string, string> = {
    type: "human",
    timing: { type: "sequence", props: {
      phases: [{ name: "hold", length: 1, fixed: true }],
    } },
    base: { type: "prepared", index: 0 },
    parts: [{ type: "add", props: { start: "hold", end: "end", angles: { head: [6, 0, 0] } } }],
    policy: { family: "rest" },
  };
  const child: IAutoMovieMotionDefinition = {
    name: "rest",
    parameters: [{ type: "human", name: "act" }],
    commands: [{ type: "compose", source: "template", input: "act", law }],
    outputs: [0],
  };
  const compiled: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({
    roots: [child, {
      name: "nested",
      parameters: [{ type: "human", name: "other" }],
      commands: [{
        type: "call", source: "rest", definition: child,
        bindings: [{ type: "input", source: "other", target: "act" }],
      }],
      outputs: [0],
    }],
  });
  assert.ok(compiled.success);
  const plan: IAutoMovieMotionPlan = compiled.value;
  law.policy.family = "edited";
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({});
  const reads: string[] = [];
  const bound: ReturnType<typeof plan.bind> = plan.bind([
    {
      type: "human", name: "act", context,
      binding: {
        get parts(): readonly IAutoMovieMotionHumanPreparedPart[] {
          reads.push("first");
          return [base];
        },
      },
    },
    {
      type: "human", name: "other", context,
      binding: {
        lengths: { hold: 2 },
        get parts(): readonly IAutoMovieMotionHumanPreparedPart[] {
          reads.push("second");
          return [base];
        },
      },
    },
  ]);
  assert.ok(bound.success);
  const outputs: readonly IAutoMovieMotionOutput[] = bound.value;
  assert.deepEqual(reads, ["first", "second"]);
  assert.equal(outputs.length, 2);
  const [direct, nested]: readonly IAutoMovieMotionOutput[] = outputs;
  assert.ok(direct?.type === "human" && direct.value.success);
  assert.ok(nested?.type === "human" && nested.value.success);
  assert.deepEqual(direct.occurrence, { root: 0, path: [0], iterations: [] });
  assert.deepEqual(nested.occurrence, { root: 1, path: [0, 0], iterations: [] });
  assert.equal(direct.value.value.family, "rest");
  assert.equal(nested.value.value.family, "rest");
  assert.equal(direct.value.value.end, 1);
  assert.equal(nested.value.value.end, 2);
  const rebound: ReturnType<typeof plan.bind> = plan.bind([
    { type: "human", name: "act", context, binding: { parts: [base] } },
    {
      type: "human", name: "other", context,
      binding: {
        lengths: { hold: -1 },
        get parts(): never {
          throw new Error("A refused nested clock cannot request its base.");
        },
      },
    },
  ]);
  assert.ok(rebound.success);
  const refusal: IAutoMovieMotionOutput | undefined = rebound.value[1];
  assert.ok(refusal?.type === "human" && !refusal.value.success);
  assert.equal(refusal.value.value, null);
  assert.equal(refusal.value.errors[0]?.axis, "phases[0].length");
});

test("a malformed nested human declaration reports every local structural defect before binding", (): void => {
  const result: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({
    roots: [{
      name: "root",
      parameters: [{ type: "human", name: "act" }],
      outputs: [0],
      commands: [{
        type: "call",
        source: "outer",
        bindings: [{ type: "input", source: "act", target: "local" }],
        definition: {
          name: "child",
          parameters: [{ type: "human", name: "local" }],
          outputs: [0],
          commands: [{
            type: "compose",
            source: "nested",
            input: "local",
            law: {
              type: "human",
              timing: { type: "prepared", index: -1 },
              base: { type: "slot", slot: 0 },
              parts: [{ type: "prepared", index: 0.5 }],
              policy: {},
            },
          }],
        },
      }],
    }],
  });
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.deepEqual(result.errors.map(({ origin }: IAutoMovieMotionProgramError): string => origin), ["nested", "nested", "nested"]);
  assert.deepEqual(result.errors.map(({ path }: IAutoMovieMotionProgramError): string | undefined => path.split(".law.").at(-1)), [
    "timing.index", "base.slot", "parts[0].index",
  ]);
});
