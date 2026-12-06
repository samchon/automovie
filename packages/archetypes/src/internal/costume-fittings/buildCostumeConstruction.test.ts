import type { IAutoMovieAffordance, IAutoMovieModelPart } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
