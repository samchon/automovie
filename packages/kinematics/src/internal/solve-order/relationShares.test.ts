import type { IAutoMovieResolvedFrame } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { writeLead } from "../staged-motion/writeLead";
import { EXCAVATOR_RIG } from "../test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { TWO_LEGGED_RIG } from "../test/TWO_LEGGED_RIG";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { relateBodies } from "../test/relateBodies";
import { relationShares } from "./relationShares";

const on = (body: number, link: number = 0): IAutoMovieResolvedFrame => ({
  type: "fixed", body, link, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
});

/** Bodies on the ground, and a beam that they hold one after the other. */
const passOn = (holds: readonly Omit<relateBodies.IRelation, "b">[], end: number = 6): relateBodies.IRelated => relateBodies({
  end,
  bodies: [
    { rig: GROUND_RIG, fixed: true }, { rig: EXCAVATOR_RIG }, { rig: TWO_LEGGED_RIG }, { rig: FOUR_LEGGED_RIG }, { rig: GROUND_RIG, id: "beam" },
  ],
  relations: [...holds.map((one) => ({ ...one, b: on(4) })), ...[1, 2, 3].map((body) => ({ id: `stands-${body}`, a: on(0), b: on(body) }))],
});

/** The parts of the first relations at both ends and in the middle of each phase. */
const partsOf = ({ staging, schedule }: relateBodies.IRelated, count: number): readonly (readonly number[])[][] =>
  schedule.phases.map(({ interval }, phase) => {
    const rows = relationShares(staging, schedule, phase);
    return [interval.start, (interval.start + interval.end) / 2, interval.end].map((second) => Array.from({ length: count }, (_, relation): number => {
      const row = rows.find((one) => one.relation === relation);
      const curve = row ? writeLead(schedule, staging.statements[relation]!, row.share, interval) : null;
      return curve ? evaluateStagedCurve(curve, second)[0]! : 0;
    }));
  });

/** Every part lies between 0 and 1, their sum is 1, and none jumps from one phase to the next. */
const checkParts = (phases: readonly (readonly (readonly number[])[])[]): void => {
  for (const [index, phase] of phases.entries()) {
    for (const parts of phase) {
      assert.ok(parts.every((part) => part > -1e-12 && part < 1 + 1e-12), parts.join(" "));
      assert.ok(Math.abs(parts.reduce((sum, part) => sum + part, 0) - 1) < 1e-12, parts.join(" "));
    }
    const next = phases[index + 1]?.[0];
    if (next) phase.at(-1)!.forEach((part, relation) => assert.ok(Math.abs(part - next[relation]!) < 1e-12, `relation ${relation} behind phase ${index}`));
  }
};

describe("The parts of several leaders", (): void => {
  test("three that hold at one time pass the lead on without a jump", (): void => {
    const phases = partsOf(passOn([
      { id: "one", a: on(1, 4), to: 3 }, { id: "two", a: on(2, 2), from: 1, to: 5 }, { id: "three", a: on(3, 2), from: 2 },
    ]), 3);
    checkParts(phases);
    assert.deepEqual(phases[0]![0], [1, 0, 0]);
    assert.deepEqual(phases.at(-1)!.at(-1), [0, 0, 1]);
    // At 2.5 s the first step is at 3/4 and the second at 1/6 of its time.
    const step = (u: number): number => (3 - 2 * u) * u * u;
    const middle = phases[2]![1]!;
    [1 - step(3 / 4), step(3 / 4) - step(1 / 6), step(1 / 6)].forEach((part, at) => assert.ok(Math.abs(middle[at]! - part) < 1e-12));
  });

  test("one that only helps for a while never leads", (): void => {
    const phases = partsOf(passOn([{ id: "holds", a: on(1, 4) }, { id: "helps", a: on(2, 2), from: 2, to: 4 }]), 2);
    assert.ok(phases.flat().every(([holds, helps]) => holds === 1 && helps === 0));
  });

  test("two of the same time share evenly, and hand over together", (): void => {
    const phases = partsOf(passOn([{ id: "left", a: on(1, 4), to: 4 }, { id: "right", a: on(2, 2), to: 4 }, { id: "next", a: on(3, 2), from: 2 }]), 3);
    checkParts(phases);
    assert.deepEqual(phases[0]![0], [0.5, 0.5, 0]);
  });

  test("a link that changes its contact stays the leader that it was", (): void => {
    const phases = partsOf(passOn([{ id: "first", a: on(1, 4), to: 2 }, { id: "again", a: on(1, 4), from: 1, to: 4 }, { id: "other", a: on(2, 2), from: 0.5 }]), 3);
    // The contact with the lower number speaks for the link while both hold.
    checkParts(phases.map((phase) => phase.map(([first, again, other]) => [first! + again!, other!])));
  });

  test("a weaker contact on the same link cannot postpone a handover", (): void => {
    for (const meet of ["surfaces", "frames"] as const) {
      const related = passOn([
        { id: "first", a: on(1, 4), to: 2 }, { id: "other", a: on(2, 2), from: 1 },
        { id: "weaker", a: on(1, 4), from: 2, meet },
      ], 4);
      const statements = related.staging.statements.map((one, index) =>
        index === 2 && meet === "frames" && one.statement.type === "relation"
          ? { ...one, statement: { ...one.statement, hold: { turnY: { type: "open" as const } } } }
          : one);
      for (const reverse of [false, true]) {
        const staging = {
          ...related.staging,
          statements: statements.map((one, index) =>
            reverse && index === 2 ? { ...one, frames: [...one.frames].reverse() } : one),
        };
        const phases = partsOf({ staging, schedule: related.schedule }, 3);
        checkParts(phases);
        assert.deepEqual(phases[1]![1], [0.5, 0.5, 0]);
        assert.deepEqual(phases[1]![2], [0, 1, 0]);
      }
    }
  });

  test("a stated lead keeps its own part outside the inferred handover", (): void => {
    const phases = partsOf(passOn([
      { id: "first", a: on(1, 4), to: 2 }, { id: "other", a: on(2, 2), from: 1 },
      { id: "released", a: on(1, 4), from: 2, lead: 0 },
    ], 4), 3);
    assert.deepEqual(phases[1]![2], [0, 1, 0]);
    assert.equal(phases.at(-1)![1]![2], 0);
  });

  test("a relation that is called off hands over until then", (): void => {
    const holds = [{ id: "one", a: on(1, 4), to: 3 }, { id: "two", a: on(2, 2), from: 1 }] as const;
    const { staging, schedule } = passOn(holds);
    const [one, ...others] = staging.statements;
    const called = { ...staging, statements: [{ ...one!, to: 1, cuts: Int32Array.of(one!.to) }, ...others] };
    for (const phase of schedule.phases.keys())
      assert.deepEqual(relationShares(called, schedule, phase), relationShares(staging, schedule, phase));
  });
});
