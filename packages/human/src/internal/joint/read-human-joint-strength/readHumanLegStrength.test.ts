import { nclose } from "@automovie/config";
import type { IAutoMovieRigFactor, IAutoMovieRigStrength } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_LEG_STRENGTH } from "./HUMAN_LEG_STRENGTH";
import type { IHumanJointStrengthPerson } from "./IHumanJointStrengthPerson";
import { readHumanLegStrength } from "./readHumanLegStrength";

const PEOPLE: readonly IHumanJointStrengthPerson[] = [
  { male: true, height: 1.748, mass: 72.8 },
  { male: false, height: 1.606, mass: 62.1 },
];
const MOTIONS = Object.keys(HUMAN_LEG_STRENGTH) as (keyof typeof HUMAN_LEG_STRENGTH)[];

/** Whether the factors rise to one greatest row and fall after it. */
function hasOnePeak(rows: readonly IAutoMovieRigFactor[]): boolean {
  const steps: readonly number[] = rows.slice(1).map(({ factor }, index) => Math.sign(factor - rows[index]!.factor));
  return steps.every((step, index) => index === 0 || step <= steps[index - 1]!);
}

describe("The strength of a leg", (): void => {
  test("a held joint has its whole torque, and a faster one less", (): void => {
    for (const person of PEOPLE)
      for (const motion of MOTIONS) {
        const rows: readonly IAutoMovieRigFactor[] = readHumanLegStrength(person, motion).bySpeed!;
        assert.equal(rows.find(({ at }) => at === 0)!.factor, 1);
        const driving = rows.filter(({ at }) => at >= 0);
        for (let index: number = 1; index < driving.length; ++index)
          assert.ok(driving[index]!.factor < driving[index - 1]!.factor && driving[index]!.factor > 0, motion);
      }
  });

  test("braking is stronger than driving at the same speed", (): void => {
    for (const person of PEOPLE)
      for (const motion of MOTIONS) {
        const rows: readonly IAutoMovieRigFactor[] = readHumanLegStrength(person, motion).bySpeed!;
        for (const { at, factor } of rows.filter((row) => row.at < 0))
          assert.ok(factor > rows.find((row) => row.at === -at)!.factor, motion);
      }
  });

  test("the rows rise over one best angle, which has nearly the whole torque", (): void => {
    for (const person of PEOPLE)
      for (const motion of MOTIONS) {
        const { byValue, bySpeed }: IAutoMovieRigStrength.IDirection = readHumanLegStrength(person, motion);
        assert.ok(hasOnePeak(byValue!), motion);
        const best: number = Math.max(...byValue!.map(({ factor }) => factor));
        assert.ok(best <= 1 && best > 0.98, `${motion} ${best}`);
        for (const rows of [byValue!, bySpeed!])
          assert.ok(rows.every(({ at }, index) => index === 0 || at > rows[index - 1]!.at), motion);
      }
  });

  test("a stretched knee pushes with less than a bent one, and a pointed foot with less than a raised one", (): void => {
    const edge = (motion: (typeof MOTIONS)[number], at: 0 | -1): number =>
      readHumanLegStrength(PEOPLE[0]!, motion).byValue!.at(at)!.factor;
    assert.ok(edge("kneeExtension", 0) < edge("kneeExtension", -1));
    assert.ok(edge("anklePlantarflexion", 0) < edge("anklePlantarflexion", -1));
    assert.ok(edge("hipFlexion", 0) > edge("hipFlexion", -1));
  });

  test("the torque grows with weight and height alike", (): void => {
    const [small] = PEOPLE;
    const large: IHumanJointStrengthPerson = { ...small!, height: 1.1 * small!.height, mass: 1.2 * small!.mass };
    for (const motion of MOTIONS) {
      const [one, other] = [readHumanLegStrength(small!, motion), readHumanLegStrength(large, motion)];
      assert.ok(nclose(other.most / one.most, 1.32, 1e-12));
      assert.deepEqual([other.byValue, other.bySpeed], [one.byValue, one.bySpeed]);
    }
  });
});
