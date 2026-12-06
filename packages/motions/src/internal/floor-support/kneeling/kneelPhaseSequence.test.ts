import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import {
  WALK_ROOT_REFERENCE_HIP,
} from "../../locomotion/WALK_ROOT_REFERENCE_HIP";
import type { IKneelPhase } from "./IKneelPhase";
import { kneelPhaseSequence } from "./kneelPhaseSequence";

// A hip four times the walk's reference doubles every phase (Alexander's
// square-root scaling); both factors are powers of two, so the lengths are exact.
const TALL = { hipHeight: 4 * WALK_ROOT_REFERENCE_HIP };

test("goes down through the keys, marks and holds at the bottom, and rises back at the same lengths", (): void => {
  assert.deepEqual(kneelPhaseSequence(TALL, 4, "both", ["secondKnee"], 0.5, true), [
    { name: "stepBack", duration: 1.4, from: 0, to: 1 },
    { name: "lowering", duration: 2, from: 1, to: 2 },
    { name: "kneeContact", duration: 1.8, from: 2, to: 3 },
    { name: "secondKnee", duration: 0, from: 3, to: 3 },
    { name: "settled", duration: 0.5, from: 3, to: 3 },
    { name: "kneeOff", duration: 1.8, from: 3, to: 2 },
    { name: "frontUp", duration: 2, from: 2, to: 1 },
    { name: "stepForward", duration: 1.4, from: 1, to: 0 },
    { name: "stood", duration: 0, from: 0, to: 0 },
  ] satisfies IKneelPhase[]);
});

test("ends on the hold when the kneel does not rise", (): void => {
  const phases: IKneelPhase[] = kneelPhaseSequence(TALL, 3, "one", ["kneeContact"], 2, false);
  assert.deepEqual(
    phases.map(({ name }: IKneelPhase): string => name),
    ["stepBack", "lowering", "kneeContact", "settled"],
  );
  assert.deepEqual(phases.at(-1), { name: "settled", duration: 2, from: 2, to: 2 });
});

test("names each kind's rise from its own bottom key", (): void => {
  const table: readonly [Parameters<typeof kneelPhaseSequence>[2], number, readonly string[]][] = [
    ["one", 3, ["kneeOff", "stepForward"]],
    ["both", 4, ["kneeOff", "frontUp", "stepForward"]],
    ["sitBack", 5, ["seatOff", "kneeOff", "frontUp", "stepForward"]],
  ];
  for (const [kind, keys, rise] of table) {
    const phases: IKneelPhase[] = kneelPhaseSequence(TALL, keys, kind, [], 0, true);
    const up: IKneelPhase[] = phases.slice(keys, -1);
    assert.deepEqual(up.map(({ name }: IKneelPhase): string => name), rise, kind);
    // Each rising phase mirrors the descending phase between the same keys.
    for (const phase of up) {
      const down: IKneelPhase = phases.find(
        ({ from, to }: IKneelPhase): boolean => from === phase.to && to === phase.from,
      )!;
      assert.equal(phase.duration, down.duration, `${kind} ${phase.name}`);
    }
  }
});

test("scales every length by the square root of the hip over the reference", (): void => {
  const reference: IKneelPhase[] = kneelPhaseSequence(
    { hipHeight: WALK_ROOT_REFERENCE_HIP },
    4,
    "both",
    [],
    0,
    false,
  );
  assert.deepEqual(
    reference.slice(0, 3).map(({ duration }: IKneelPhase): number => duration),
    [0.7, 1.0, 0.9],
  );
  const doubled: IKneelPhase[] = kneelPhaseSequence(TALL, 4, "both", [], 0, false);
  for (let i: number = 0; i < 3; ++i)
    assert.equal(doubled[i]!.duration, 2 * reference[i]!.duration);
});
