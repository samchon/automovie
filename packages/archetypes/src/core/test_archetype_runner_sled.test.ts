import {
  AutoMovieArchetypeRunnerSled,
  type AutoMovieArchetype,
} from "@automovie/archetypes";
import type {
  IAutoMovieAffordance,
  IAutoMovieBodyMeasure,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanFixture } from "../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";

/**
 * A runner sled carries a stock seated adult as the `sledRide` law reads it.
 *
 * Scenarios, for each of Paricon's three sleds and each stored adult:
 *
 * 1. The model keeps Paricon's assembled length, 20.5 in width, 6.5 in height and
 *    weight.
 * 2. The `deck` surface is at least as wide as the seated hips, twice the hip half
 *    width plus a thigh radius, the width `sledRide` requires.
 * 3. `leftRail` and `rightRail` stand at the deck's top beside the hips, outside
 *    them on the rider's left (`+X`) and right, and within the reach of an
 *    upright seated trunk's arm.
 * 4. Legs stretched forward from the seated hips end on the sled.
 * 5. Without a seed the first model is built, a seed replays its model and seeds
 *    reach more than one model.
 */
export async function test_archetype_runner_sled(): Promise<void> {
  const findings: string[] = [];
  const figures: Readonly<
    Record<AutoMovieArchetypeRunnerSled.Model, readonly [number, number]>
  > = {
    flexibleFlyer54: [54, 13],
    flexibleFlyer48: [48, 12],
    flexibleFlyer60: [60, 14],
  };
  const people: IAutoMovieBodyMeasure[] = [];
  for (const name of humanFixture.NAMES)
    people.push((await humanFixture(name)).measure);
  for (const model of Object.keys(
    figures,
  ) as AutoMovieArchetypeRunnerSled.Model[]) {
    const sled: AutoMovieArchetype<
      AutoMovieArchetypeRunnerSled.Affordance,
      AutoMovieArchetypeRunnerSled.Dimension
    > = AutoMovieArchetypeRunnerSled.create({ model });
    const [inches, pounds]: readonly [number, number] = figures[model];
    if (
      !near(sled.dimensions.length!, inches * IN) ||
      !near(sled.dimensions.width!, 20.5 * IN) ||
      !near(sled.dimensions.height!, 6.5 * IN) ||
      !near(sled.dimensions.mass!, pounds * LB)
    )
      findings.push(`${model}: the figures are not Paricon's`);
    const length: number = sled.dimensions.length!;
    const height: number = sled.dimensions.height!;
    const deck: IAutoMovieAffordance = sled.affordance("deck");
    const left: IAutoMovieAffordance = sled.affordance("leftRail");
    const right: IAutoMovieAffordance = sled.affordance("rightRail");
    const hipsZ: number = -length / 2 + AutoMovieArchetypeRunnerSled.SEAT;
    if (deck.kind !== "surface" || !near(deck.frame.translation.y, height))
      findings.push(`${model}: the deck is not a surface at the deck's top`);
    for (const measure of people) {
      const hips: number = 2 * (measure.hipHalfWidth + measure.thighRadius);
      if (!((deck.width ?? 0) >= hips))
        findings.push(`${model}: the deck is narrower than ${hips} m of hips`);
      const arm: number = measure.upperArm + measure.forearm + measure.hand;
      const shoulder: number =
        height +
        measure.thighRadius +
        measure.shoulderHeight -
        measure.hipHeight;
      for (const [rail, sign] of [
        [left, 1],
        [right, -1],
      ] satisfies [IAutoMovieAffordance, number][]) {
        const at: IAutoMovieVector3 = rail.frame.translation;
        const reach: number = Math.hypot(
          Math.abs(at.x) - measure.shoulderHalfWidth,
          shoulder - at.y,
          at.z - hipsZ,
        );
        if (
          rail.kind !== "socket" ||
          Math.sign(at.x) !== sign ||
          !(Math.abs(at.x) >= hips / 2) ||
          !near(at.y, height) ||
          !near(at.z, hipsZ) ||
          !(reach <= arm)
        )
          findings.push(
            `${model}: the ${rail.id} is not beside the hips within ${arm} m (${reach} m)`,
          );
      }
      if (!(hipsZ + measure.thigh + measure.shank <= length / 2))
        findings.push(`${model}: stretched legs overrun the sled`);
    }
  }

  const unseeded: string | null = AutoMovieArchetypeRunnerSled.create().name;
  const drawn: (string | null)[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(
    (seed: number): string | null =>
      AutoMovieArchetypeRunnerSled.create({}, seed).name,
  );
  if (unseeded !== "runner sled flexibleFlyer54")
    findings.push(`the unseeded sled is ${unseeded}`);
  if (AutoMovieArchetypeRunnerSled.create({}, 3).name !== drawn[3])
    findings.push("a seed does not replay its model");
  if (new Set(drawn).size < 2) findings.push("seeds reach a single model");
  TestValidator.equals(
    "a runner sled carries a stock seated adult",
    findings,
    [],
  );
}

/** An inch, metres. */
const IN: number = 0.0254;

/** A pound, kilograms. */
const LB: number = 0.45359237;

/** Whether two lengths or masses agree to a micrometre or a milligram. */
function near(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) <= 1e-6;
}
