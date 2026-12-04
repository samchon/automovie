import { AutoMovieArchetypeMass } from "../index";
import type {
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose } from "../../../../test/src/support/numeric/nclose";

/**
 * `AutoMovieArchetypeMass.parts` shares a total mass over the parts by the
 * weights `AutoMovieArchetypeMass.of` uses, so a broken piece weighs what its
 * parts weighed in the whole.
 *
 * Scenarios:
 *
 * 1. Two boxes of 1 and 2 cubic metres under 3 kg weigh 1 kg and 2 kg.
 * 2. With the larger box's density halved they weigh 1.5 kg each.
 * 3. Shares of 3 and 1 replace the volumes: 2.25 kg and 0.75 kg.
 * 4. A plane, which has no volume, weighs 0 kg and leaves the boxes' masses as
 *    they were; a model of planes only weighs 0 kg throughout.
 * 5. The centre the parts' masses place, each at its box's centre, is `of`'s
 *    centre of mass, under each of the weightings above.
 * 6. No-solid part inventory is distinct from positive-mass body construction: of
 *    still refuses planes alone, and parts still refuses solid-bearing all-zero
 *    shares or an invalid total mass.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes the part inventory's zero-mass entries from the positive-mass body requirement and states the six allocation and centre cases.
 * @evidence contracts/development/testing.md#behavioral-verification Uses `parts` and `of` on boxes, planes and authored share values. It checks complete part inventories, finite part masses, the resulting centre and refusals for invalid totals, zero solid shares and bodies without solids.
 * @evidence contracts/development/testing.md#independent-expectations Two boxes of 1 and 2 cubic metres split 3 kg as 1 and 2 kg. Halving the second density makes equal masses. Authored shares 3 to 1 give 2.25 and 0.75 kg. Those allocations and the authored box centres give independent weighted centres.
 */
export function test_archetype_mass_parts(): void {
  const findings: string[] = [];
  const EPSILON: number = 1e-12;
  function part(
    id: string,
    shape: IAutoMoviePrimitiveShape,
    at: IAutoMovieVector3,
  ): IAutoMovieModelPart {
    return {
      id,
      name: null,
      geometry: { type: "primitive", shape },
      material: null,
      attachedBone: null,
      transform: {
        translation: at,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
  }
  const a: IAutoMovieModelPart = part(
    "a",
    { type: "box", width: 1, height: 1, depth: 1 },
    { x: 0, y: 0.5, z: 0 },
  );
  const b: IAutoMovieModelPart = part(
    "b",
    { type: "box", width: 1, height: 1, depth: 2 },
    { x: 2, y: 0.5, z: 0 },
  );
  const plane: IAutoMovieModelPart = part(
    "floor",
    { type: "plane", width: 4, depth: 4 },
    { x: 0, y: 0, z: 0 },
  );

  for (const [label, parts, density, shares, expected] of [
    ["by volume", [a, b], {}, {}, { a: 1, b: 2 }],
    ["with b's density halved", [a, b], { b: 0.5 }, {}, { a: 1.5, b: 1.5 }],
    ["by shares", [a, b], {}, { a: 3, b: 1 }, { a: 2.25, b: 0.75 }],
    ["beside a plane", [a, b, plane], {}, {}, { a: 1, b: 2, floor: 0 }],
  ] as const) {
    const got: Record<string, number> = AutoMovieArchetypeMass.parts(
      parts,
      3,
      density,
      shares,
    );
    for (const [id, mass] of Object.entries(expected) as [string, number][])
      if (!nclose(got[id] ?? Number.NaN, mass, EPSILON))
        findings.push(`${label}: ${id} weighs ${got[id]} kg, not ${mass} kg`);
    if (Object.keys(got).length !== Object.keys(expected).length)
      findings.push(`${label}: masses for ${Object.keys(got).join(", ")}`);

    // 5. The parts' masses place `of`'s centre.
    const total: number = Object.values(got).reduce(
      (sum: number, m: number): number => sum + m,
      0,
    );
    const centre: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const p of parts) {
      const at: IAutoMovieVector3 = p.transform!.translation;
      const m: number = got[p.id] ?? 0;
      centre.x += (m * at.x) / total;
      centre.y += (m * at.y) / total;
      centre.z += (m * at.z) / total;
    }
    const of: IAutoMovieVector3 = AutoMovieArchetypeMass.of(
      parts,
      3,
      density,
      shares,
    ).centerOfMass;
    if (
      !nclose(of.x, centre.x, EPSILON) ||
      !nclose(of.y, centre.y, EPSILON) ||
      !nclose(of.z, centre.z, EPSILON)
    )
      findings.push(
        `${label}: the parts place the centre at ${JSON.stringify(centre)}, of at ${JSON.stringify(of)}`,
      );
  }

  // 4. Planes alone weigh nothing.
  const planes: Record<string, number> = AutoMovieArchetypeMass.parts(
    [plane],
    3,
  );
  if (
    !nclose(planes.floor ?? Number.NaN, 0, 0) ||
    Object.keys(planes).length !== 1
  )
    findings.push(`planes alone: the floor weighs ${planes.floor} kg`);
  if (Object.keys(AutoMovieArchetypeMass.parts([], 3)).length !== 0)
    findings.push("an empty part inventory acquired a mass record");
  const invalid: readonly [string, () => unknown, string][] = [
    [
      "positive-mass body without solids",
      (): AutoMovieArchetypeMass.IProperties =>
        AutoMovieArchetypeMass.of([plane], 3),
      "positive solid volume or mass share",
    ],
    [
      "solid with zero shares",
      (): Record<string, number> =>
        AutoMovieArchetypeMass.parts([a], 3, {}, { a: 0 }),
      "positive solid volume or mass share",
    ],
    [
      "no-solid inventory with invalid total mass",
      (): Record<string, number> => AutoMovieArchetypeMass.parts([plane], 0),
      "positive total mass",
    ],
  ];
  for (const [label, read, reason] of invalid) {
    let refused: boolean = false;
    try {
      read();
    } catch (error) {
      refused = error instanceof Error && error.message.includes(reason);
    }
    if (!refused)
      findings.push(`${label}: the actual admission boundary was bypassed`);
  }
  TestValidator.equals("parts weigh their share of the whole", findings, []);
}
