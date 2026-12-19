import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeDonkey } from "../../models/animals/domestic/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "../../models/animals/equine/AutoMovieArchetypePony";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";

/** The four lengths no source read measures in a pony or a donkey. */
const PROVISIONAL: readonly string[] = [
  "foreDigit",
  "hindCannon",
  "hindDigit",
  "trunkSpan",
];

/**
 * The withers-height indices of V. Eisenmann's sheet (Anglais_Withers_heigth_indices.xls,
 * https://vera-eisenmann.com/withers-height-estimations?lang=en), after Willoughby 1974:
 * the withers height is the index times the bone's length. Read from the
 * sheet's cells: the "Small Ponys" column is E1, its humerus E2, femur E3,
 * radius E4, tibia E5 and MC III E6; the "Donkeys" column is C28, its humerus
 * C29, femur C30, radius C31, tibia C32 and MC III C33.
 */
const SMALL_PONY = { humerus: 4.72, radius: 4.12, metacarpal: 6.24, femur: 3.46, tibia: 3.88 };
const DONKEY = { humerus: 4.81, radius: 3.94, metacarpal: 5.78, femur: 3.5, tibia: 3.71 };

interface IEquid {
  create(
    params: Record<string, unknown>,
    seed: number,
  ): AutoMovieArchetype.IAdmission<AutoMovieArchetype>;
}

interface IBar {
  height: number;
  top: { x: number; y: number; z: number };
}

/** A bar part drawn as a capsule: its height and its higher end. */
function bar(model: AutoMovieArchetype, id: string): IBar {
  const part = model.parts.find((entry) => entry.id === id);
  const geometry = part?.geometry as
    | { type: "primitive"; shape: { type: string; height?: number } }
    | undefined;
  assert.ok(
    part !== undefined &&
      part.transform !== null &&
      geometry?.type === "primitive" &&
      geometry.shape.height !== undefined,
    `${id} is not a placed bar`,
  );
  const { translation: t, rotation: q } = part.transform;
  const half: number = geometry.shape.height / 2;
  const axis = {
    x: 2 * (q.x * q.y - q.z * q.w) * half,
    y: (1 - 2 * (q.x * q.x + q.z * q.z)) * half,
    z: 2 * (q.y * q.z + q.x * q.w) * half,
  };
  const sign: number = axis.y >= 0 ? 1 : -1;
  return {
    height: geometry.shape.height,
    top: {
      x: t.x + sign * axis.x,
      y: t.y + sign * axis.y,
      z: t.z + sign * axis.z,
    },
  };
}

function dimensionsOf(
  model: AutoMovieArchetype,
): Readonly<Partial<Record<string, number>>> {
  return model.dimensions;
}

/**
 * A pony's and a donkey's five bones that Eisenmann's indices measure stand at
 * the withers height over the index, whatever the height; the four no source
 * read measures are provisional, say so, take no author's value, and show in
 * the body as their dimensions state. A horse states no such band.
 */
describe.each([
  ["a pony", AutoMovieArchetypePony, SMALL_PONY],
  ["a donkey", AutoMovieArchetypeDonkey, DONKEY],
] as const)("%s", (_name, family: IEquid, index) => {
  const build = (params: Record<string, unknown>): AutoMovieArchetype =>
    requireArchetypeFixture(family.create(params, 1));
  const model: AutoMovieArchetype = build({});

  test("marks exactly the four unmeasured bones provisional, not measured", () => {
    const bands = model.provenance.bands as Readonly<
      Record<string, { provisional?: boolean; source: string } | undefined>
    >;
    for (const name of PROVISIONAL) {
      const band = bands[name];
      assert.ok(band !== undefined, `${name} has no band`);
      assert.equal(band.provisional, true, `${name} is not provisional`);
      assert.ok(
        band.source.startsWith("not measured for this species"),
        `${name}: ${band.source}`,
      );
    }
    for (const name of Object.keys(index))
      assert.notEqual(bands[name]?.provisional, true, `${name} is provisional`);
  });

  test("lays each unmeasured bone over the withers height as its dimension states", () => {
    const withers: number = dimensionsOf(model).withersHeight!;
    const lengths: [string, number][] = [
      ["foreDigit", bar(model, "leftForePastern").height],
      ["hindCannon", bar(model, "leftHindCannon").height],
      ["hindDigit", bar(model, "leftHindPastern").height],
      [
        "trunkSpan",
        bar(model, "leftForeHumerus").top.z - bar(model, "leftHindFemur").top.z,
      ],
    ];
    for (const [name, length] of lengths) {
      const value: number | undefined = dimensionsOf(model)[name];
      assert.ok(value !== undefined && value > 0, `${name} is ${value}`);
      assert.ok(
        Math.abs(length - withers * value) < 1e-6,
        `${name}: the body shows ${length} m, the dimension states ${withers * value} m`,
      );
    }
  });

  test("refuses an author's value for an unmeasured bone, naming it", () => {
    for (const name of PROVISIONAL) {
      const refused = family.create({ [name]: 0.2 }, 1);
      assert.equal(refused.success, false, `${name} is accepted`);
      assert.ok(
        !refused.success &&
          (refused.errors ?? []).some(
            (error) => error.axis === name || error.path.includes(name),
          ),
        `${name}: ${JSON.stringify(refused)}`,
      );
    }
  });

  test("draws the five measured bones as the withers height over their index, for each height drawn",() => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const sized: AutoMovieArchetype = requireArchetypeFixture(
        family.create({}, seed),
      );
      const withers: number = dimensionsOf(sized).withersHeight!;
      const bones: [string, number, number][] = [
        ["humerus", bar(sized, "leftForeHumerus").height, index.humerus],
        ["radius", bar(sized, "leftForeRadius").height, index.radius],
        ["third metacarpal", bar(sized, "leftForeCannon").height, index.metacarpal],
        ["femur", bar(sized, "leftHindFemur").height, index.femur],
        ["tibia", bar(sized, "leftHindTibia").height, index.tibia],
      ];
      for (const [name, length, ratio] of bones)
        assert.ok(
          Math.abs(length - withers / ratio) < 1e-6,
          `${name} at seed ${seed}, ${withers} m, is ${length} m, not ${withers / ratio} m`,
        );
    }
  });
});

describe("a horse", () => {
  test("states no provisional bone band", () => {
    const horse: AutoMovieArchetype = requireArchetypeFixture(
      (AutoMovieArchetypeHorse as IEquid).create({}, 1),
    );
    const bands: Readonly<Record<string, unknown>> = horse.provenance.bands;
    for (const name of PROVISIONAL)
      assert.equal(bands[name], undefined, `${name} has a band`);
  });
});
