import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeHorse } from "../../animals/equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeDonkey } from "../../animals/domestic/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypePony } from "../../animals/equine/AutoMovieArchetypePony";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { EQUINE_INDICES } from "../../internal/equine-body-placement/EQUINE_INDICES";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";

const PROVISIONAL: readonly string[] = [
  "foreDigit",
  "hindCannon",
  "hindDigit",
  "trunkSpan",
];

/** A bone's length: the height of the capsule that draws it, metres. */
function bone(model: AutoMovieArchetype, id: string): number {
  const part = model.parts.find((entry) => entry.id === id);
  const geometry = part?.geometry as
    | { type: "primitive"; shape: { type: string; height?: number } }
    | undefined;
  assert.ok(
    geometry?.type === "primitive" && geometry.shape.height !== undefined,
    `${id} is not a bar`,
  );
  return geometry.shape.height;
}

/**
 * A pony's and a donkey's five bones that Eisenmann's withers-height indices
 * measure are the withers height over the index; the four no source read
 * measures are provisional, and say so. A horse states no such band.
 */
describe.each([
  ["a pony", AutoMovieArchetypePony, EQUINE_INDICES.smallPony],
  ["a donkey", AutoMovieArchetypeDonkey, EQUINE_INDICES.donkey],
] as const)("%s", (_name, family, index) => {
  const model: AutoMovieArchetype = requireArchetypeFixture(
    family.create({}, 1) as AutoMovieArchetype.IAdmission<AutoMovieArchetype>,
  );
  const bands = model.provenance.bands as Readonly<
    Record<string, { provisional?: boolean; source: string } | undefined>
  >;

  test("marks exactly the four unmeasured bones provisional, not measured", () => {
    for (const name of PROVISIONAL) {
      const band = bands[name];
      assert.ok(band !== undefined, `${name} has no band`);
      assert.equal(band.provisional, true, `${name} is not provisional`);
      assert.ok(
        band.source.startsWith("not measured for this species"),
        `${name}: ${band.source}`,
      );
    }
    const others: string[] = Object.entries(bands)
      .filter(
        ([name, band]) =>
          band?.provisional === true && !PROVISIONAL.includes(name),
      )
      .map(([name]) => name);
    assert.deepEqual(
      others.filter((name) =>
        /^(humerus|radius|metacarpal|femur|tibia)$/.test(name),
      ),
      [],
    );
  });

  test("lays each unmeasured bone at its provisional value, over the withers height", () => {
    const withers: number = model.dimensions.withersHeight!;
    const lengths: [string, string][] = [
      ["foreDigit", "leftForePastern"],
      ["hindCannon", "leftHindCannon"],
      ["hindDigit", "leftHindPastern"],
    ];
    for (const [dimension, id] of lengths) {
      const value: number = model.dimensions[dimension as "withersHeight"]!;
      assert.ok(value > 0, `${dimension} is ${value}`);
      assert.ok(
        Math.abs(bone(model, id) - withers * value) < 1e-6,
        `${id} is ${bone(model, id)} m, not ${withers * value} m`,
      );
    }
  });

  test("refuses an author's value for an unmeasured bone, naming it", () => {
    for (const name of PROVISIONAL) {
      const refused = family.create({ [name]: 0.2 } as never, 1);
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

  test("draws the five measured bones as the withers height over their index", () => {
    const withers: number = model.dimensions.withersHeight!;
    const bones: [string, number, number][] = [
      ["humerus", bone(model, "leftForeHumerus"), index.humerus],
      ["radius", bone(model, "leftForeRadius"), index.radius],
      ["third metacarpal", bone(model, "leftForeCannon"), index.metacarpal],
      ["femur", bone(model, "leftHindFemur"), index.femur],
      ["tibia", bone(model, "leftHindTibia"), index.tibia],
    ];
    for (const [name, length, ratio] of bones)
      assert.ok(
        Math.abs(length - withers / ratio) < 1e-6,
        `${name} is ${length} m, not ${withers / ratio} m`,
      );
  });
});

describe("a horse", () => {
  test("states no provisional bone band", () => {
    const horse: AutoMovieArchetype = requireArchetypeFixture(
      AutoMovieArchetypeHorse.create({}, 1),
    );
    const bands = horse.provenance.bands as Readonly<Record<string, unknown>>;
    for (const name of PROVISIONAL)
      assert.equal(bands[name], undefined, `${name} has a band`);
  });
});
