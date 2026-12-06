import {
  AutoMovieArchetypeLongTool,
  AutoMovieArchetypeUnits,
} from "@automovie/archetypes";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { archetypeBandSweep } from "../../../../tooling/test-runner/src/support/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";

/**
 * A fishing rod and a forest axe stay inside their sources' dimensions for
 * every seed, measured on the produced thing; the rod is held at its butt and
 * cast from its tip, and the axe's handle is as thick as its hickory's mass
 * makes it, its edge ahead of it by the head's length.
 *
 * Scenarios:
 *
 * 1. Over 200 seeds, inside the band and spanning at least 80 % of it where it has
 *    width: a rod one of Daiwa's seven Ninja X models, 1.83 to 2.74 m long and
 *    106 to 178 g; an axe 25 in to 0.65 m long, its head 0.163 m from poll to
 *    edge, its edge 3.5 in to 0.09 m, its head 0.9 kg to 2 lb, found from the
 *    balance, and 1.2 kg whole.
 * 2. For three seeds, the rod's `grip` is at its butt, its centre half the grip's
 *    length up the rod, and its `tip` at its top end.
 * 3. For three seeds, the axe's `shaft` aperture is the diameter at which hickory
 *    of 800 kg per cubic metre over the handle's length below the head weighs
 *    the whole less the head; the head's poll is flush with the handle's back,
 *    and the `face` sits on the edge at the head's length less the handle's
 *    radius ahead of its axis, facing `+Z`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the seven rod sizes and the axe's dimensions, balance, shaft aperture, poll and cutting-face position.
 * @evidence contracts/development/testing.md#behavioral-verification Measures built colliders and grip and tip records for a fishing rod and a forest axe. The rod contact must follow the butt and tip, and the axe aperture and face must agree with the measured handle and head.
 * @evidence contracts/development/testing.md#independent-expectations Uses the Daiwa model catalogue and the stated axe dimensions and hickory density. A uniform cylinder's cross-sectional area is its shaft mass divided by density and length, which gives the asserted diameter.
 */
export function test_archetype_props_longtool_bands(): void {
  function row(
    name: string,
    minimum: number,
    maximum: number,
    source: string,
    measure: (seed: number) => number,
  ): archetypeBandSweep.IRow {
    return { name, minimum, maximum, source, measure };
  }
  const findings: string[] = archetypeBandSweep([
    row(
      "rod length",
      1.83,
      2.74,
      "Daiwa Ninja X",
      (seed: number): number =>
        archetypeExtent(
          AutoMovieArchetypeLongTool.create({ kind: "fishingRod" }, seed),
          "y",
        ).size,
    ),
    row(
      "rod mass",
      0.106,
      0.178,
      "Daiwa Ninja X",
      (seed: number): number =>
        AutoMovieArchetypeLongTool.create({ kind: "fishingRod" }, seed).body
          .mass,
    ),
    row(
      "axe length",
      25 * AutoMovieArchetypeUnits.INCH,
      0.65,
      "Gränsfors Bruk 430 and its retailer",
      (seed: number): number =>
        archetypeExtent(
          AutoMovieArchetypeLongTool.create({ kind: "forestAxe" }, seed),
          "y",
        ).size,
    ),
    row(
      "axe head length",
      0.163,
      0.163,
      "a retailer's measurement of the 430",
      (seed: number): number =>
        archetypeExtent(
          AutoMovieArchetypeLongTool.create({ kind: "forestAxe" }, seed),
          "z",
        ).size,
    ),
    row(
      "axe edge",
      3.5 * AutoMovieArchetypeUnits.INCH,
      0.09,
      "the Axe Book and a retailer",
      (seed: number): number =>
        AutoMovieArchetypeLongTool.create(
          { kind: "forestAxe" },
          seed,
        ).affordance("face").width!,
    ),
    row(
      "axe head mass",
      0.9,
      2 * AutoMovieArchetypeUnits.POUND,
      "the Axe Book and a retailer",
      (seed: number): number => {
        // The head's centre is half the edge up, the handle's half-way between the edge and the top.
        const axe: ReturnType<typeof AutoMovieArchetypeLongTool.create> =
          AutoMovieArchetypeLongTool.create({ kind: "forestAxe" }, seed);
        const length: number = archetypeExtent(axe, "y").size;
        const edge: number = axe.affordance("face").width!;
        const handle: number = (edge + length) / 2;
        return (
          (axe.body.mass * (handle - axe.body.centerOfMass!.y)) /
          (handle - edge / 2)
        );
      },
    ),
    row(
      "axe mass",
      1.2,
      1.2,
      "Gränsfors Bruk 430",
      (seed: number): number =>
        AutoMovieArchetypeLongTool.create({ kind: "forestAxe" }, seed).body
          .mass,
    ),
  ]);
  for (const seed of [0, 1, 2]) {
    const rod: ReturnType<typeof AutoMovieArchetypeLongTool.create> =
      AutoMovieArchetypeLongTool.create({ kind: "fishingRod" }, seed);
    const grip: ReturnType<typeof rod.affordance> = rod.affordance("grip");
    if (
      Math.abs(grip.frame.translation.y - grip.length! / 2) > 1e-12 ||
      Math.abs(
        rod.affordance("tip").frame.translation.y -
          archetypeExtent(rod, "y").high,
      ) > 1e-12
    )
      findings.push(`fishingRod@${seed}: the grip or the tip is off its end`);

    const axe: ReturnType<typeof AutoMovieArchetypeLongTool.create> =
      AutoMovieArchetypeLongTool.create({ kind: "forestAxe" }, seed);
    const length: number = archetypeExtent(axe, "y").size;
    const face: ReturnType<typeof axe.affordance> = axe.affordance("face");
    const edge: number = face.width!;
    const handle: number = axe.body.mass - axe.dimensions.headMass!;
    const diameter: number = Math.sqrt(
      (4 * handle) / (Math.PI * 800 * (length - edge)),
    );
    const shaft: ReturnType<typeof axe.affordance> = axe.affordance("shaft");
    const out: { x: number; y: number; z: number } =
      AutoMovieEngineQuaternion.rotateVector(face.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      });
    if (
      Math.abs(shaft.aperture! - diameter) > 1e-9 ||
      Math.abs(archetypeExtent(axe, "z").low + diameter / 2) > 1e-9 ||
      Math.abs(
        face.frame.translation.z - (axe.dimensions.headLength! - diameter / 2),
      ) > 1e-9 ||
      Math.abs(out.z - 1) > 1e-9
    )
      findings.push(
        `forestAxe@${seed}: the handle is not sized by its hickory, or the edge is off the head's front`,
      );
  }
  TestValidator.equals(
    "the fishing rod and the forest axe stay in their cited bands",
    findings,
    [],
  );
}
