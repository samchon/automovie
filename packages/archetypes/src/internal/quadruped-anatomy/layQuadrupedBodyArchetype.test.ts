import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { HORSE_PROFILE } from "./HORSE_PROFILE";
import { layQuadrupedBodyArchetype } from "./layQuadrupedBodyArchetype";
import { rigEquineArchetype } from "./rigEquineArchetype";

describe("layQuadrupedBodyArchetype", (): void => {
  test("lays torso barrels, axial parts and all four limb bone chains on the builder", (): void => {
    const draw = new AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension>(
      "horse",
      AutoMovieArchetypeEquine.UNITS,
      undefined,
      {},
    );
    const withers = 1.6;
    const girth = HORSE_PROFILE.girth(withers);
    const rig = rigEquineArchetype(
      {
        withersHeight: withers,
        girth,
        mass: 500,
        stirrupDrop: 0.55,
        stirrupWidth: 0.12,
        tempo: 1,
        breechingDrop: 0.35,
        seatSize: 0.44,
        reinWidth: 0.016,
      },
      HORSE_PROFILE.body,
    );
    const builder = new AutoMovieArchetypeBuilder<string, AutoMovieArchetypeEquine.Dimension>({
      name: "horse",
      draw,
      material: "skin",
    });
    const barrel = layQuadrupedBodyArchetype(HORSE_PROFILE.body, builder, withers, rig);
    assert.ok(barrel.trunk.length > 0 && barrel.hindquarters.length > 0);
    const built = builder.build(500);
    const partIds = new Set(built.parts.map((part) => part.id));
    for (const id of ["trunk", "hindquarters", "withers", "neck", "head", "tail"]) {
      assert.ok(partIds.has(id), `expected body part ${id}`);
    }
    for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
      for (const bone of AutoMovieArchetypeQuadrupedBody.BONES[limb]) {
        assert.ok(partIds.has(bone), `expected bone ${bone}`);
      }
    }
  });
});
