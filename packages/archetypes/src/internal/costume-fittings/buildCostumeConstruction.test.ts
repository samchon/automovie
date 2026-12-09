import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieModelPart } from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { IArmourProfileCell } from "./IArmourProfileCell";
import type { IArmourProfileProfile } from "./IArmourProfileProfile";
import { boxArmourCell } from "./boxArmourCell";
import { buildCostumeConstruction } from "./buildCostumeConstruction";

/** One wall spanning the profile's outer envelope's front. */
function front(profile: IArmourProfileProfile): readonly IArmourProfileCell[] {
  return [
    boxArmourCell(
      "front",
      { x: -profile.outer.x / 2, y: -profile.outer.y / 2, z: profile.outer.z / 2 - profile.wall },
      { x: profile.outer.x / 2, y: profile.outer.y / 2, z: profile.outer.z / 2 },
    ),
  ];
}

describe("buildCostumeConstruction", (): void => {
  test("builds the shell cells at the default record's mass with the wear socket at the origin", (): void => {
    const model: ReturnType<typeof buildCostumeConstruction> = buildCostumeConstruction(
      "cuirass",
      { id: "plate" },
      undefined,
      front,
    );
    assert.equal(model.id, "plate");
    assert.deepEqual(
      model.parts.map((part: IAutoMovieModelPart): string => part.id),
      ["front"],
    );
    // The Met's breastplate 22359 weighs 4536 g.
    assert.ok(nclose(model.properties.mass, 4.536));
    const wear: IAutoMovieAffordance = model.affordance("wear");
    assert.equal(wear.kind, "socket");
    assert.ok(vclose(wear.frame.translation, { x: 0, y: 0, z: 0 }));
  });

  test("publishes the fit and splits a piece riding several bones into a model per bone, each its cells' share of the mass", (): void => {
    const measure = { forearmRadius: 0.04, hand: 0.19 };
    // Three equal walls: one on the piece's bone, one on each segment bone.
    const thirds = (profile: IArmourProfileProfile): readonly IArmourProfileCell[] => {
      const [wall] = front(profile);
      const shifted = (id: string, dx: number): IArmourProfileCell =>
        boxArmourCell(
          id,
          { x: -profile.outer.x / 2 + dx, y: -profile.outer.y / 2, z: profile.outer.z / 2 - profile.wall },
          { x: profile.outer.x / 2 + dx, y: profile.outer.y / 2, z: profile.outer.z / 2 },
        );
      return [
        wall!,
        { ...shifted("finger", profile.outer.x), bone: "MiddleProximal" },
        { ...shifted("thumb", 2 * profile.outer.x), bone: "ThumbProximal" },
      ];
    };
    const model: ReturnType<typeof buildCostumeConstruction> = buildCostumeConstruction(
      "gauntlet",
      { id: "glove", measure },
      undefined,
      thirds,
    );
    const record = model.record;
    assert.ok(record?.kind === "armour");
    assert.equal(record.fitted, measure);
    assert.ok(nclose(record.height, 0.19));
    assert.deepEqual(
      record.segments.map(({ bone, model: part }) => [bone, part.id, part.parts.map(({ id }) => id)]),
      [
        [null, "glove", ["front"]],
        ["MiddleProximal", "glove-MiddleProximal", ["finger"]],
        ["ThumbProximal", "glove-ThumbProximal", ["thumb"]],
      ],
    );
    for (const { model: part } of record.segments) {
      assert.ok(nclose(part.properties.mass, model.properties.mass / 3), part.id);
      assert.ok(vclose(part.affordance("wear").frame.translation, { x: 0, y: 0, z: 0 }), part.id);
    }
    // A catalogue-sized piece on one bone is worn whole.
    const plate = buildCostumeConstruction("cuirass", { id: "plate" }, undefined, front).record;
    assert.ok(plate?.kind === "armour" && plate.fitted === null && plate.segments.length === 0);
  });

  test("turns a cell builder's geometric impossibility into a measure refusal", (): void => {
    assert.throws(
      (): void => {
        buildCostumeConstruction("greave", {}, undefined, (): never => {
          throw new RangeError("no cavity");
        });
      },
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal &&
        error.axis === "measure" &&
        error.reason === "no cavity",
    );
  });

  test("lets any other failure of the cell builder through unchanged", (): void => {
    const failure: TypeError = new TypeError("defect");
    assert.throws(
      (): void => {
        buildCostumeConstruction("mail", {}, undefined, (): never => {
          throw failure;
        });
      },
      (error: unknown): boolean => error === failure,
    );
  });

  test("refuses an unusable body measure before building any cell", (): void => {
    let built: number = 0;
    assert.throws(
      (): void => {
        buildCostumeConstruction(
          "openHelmet",
          { measure: { headRadius: 0 } },
          undefined,
          (profile: IArmourProfileProfile): readonly IArmourProfileCell[] => {
            ++built;
            return front(profile);
          },
        );
      },
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal &&
        error.axis === "measure.headRadius",
    );
    assert.equal(built, 0);
  });
});
