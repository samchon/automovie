import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";
import { BOAT_RECIPE_UNITS } from "./BOAT_RECIPE_UNITS";
import { thwartBoatHull } from "./thwartBoatHull";

type Boat = ReturnType<AutoMovieArchetypeBuilder<AutoMovieArchetypeBoat.Affordance, AutoMovieArchetypeBoat.Dimension>["build"]>;

/** One 0.9 m thwart topped at 0.4 m with its front edge at station 1. */
function thwart(facing: number, workingSeat?: boolean): Boat {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeBoat.Affordance, AutoMovieArchetypeBoat.Dimension>({
    id: "boat",
    name: "rowboat",
    material: "composite",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBoat.Dimension>("boat", BOAT_RECIPE_UNITS, undefined),
  });
  thwartBoatHull(builder, "thwart0", 0.4, 1, 0.9, facing, workingSeat);
  return builder.build(100);
}

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

function nearVector(actual: IAutoMovieVector3, x: number, y: number, z: number): void {
  near(actual.x, x);
  near(actual.y, y);
  near(actual.z, z);
}

describe("thwartBoatHull", (): void => {
  test("lays the 0.23 m board behind the front edge, on the sitter's side", (): void => {
    for (const facing of [1, -1]) {
      const part: IAutoMovieModelPart | undefined = thwart(facing).parts.find(
        (candidate: IAutoMovieModelPart): boolean => candidate.id === "seat-thwart0",
      );
      assert.ok(part !== undefined, "the board is built");
      assert.ok(part.geometry.type === "primitive" && part.geometry.shape.type === "box", "the board is a box");
      assert.ok(part.transform !== null, "the board is placed");
      near(part.geometry.shape.width, 0.9);
      near(part.geometry.shape.height, 0.03);
      near(part.geometry.shape.depth, 0.23);
      nearVector(part.transform.translation, 0, 0.385, 1 - facing * 0.115);
    }
  });

  test("seats the sitter on the front edge, facing the bow or the stern", (): void => {
    for (const facing of [1, -1]) {
      const seat: IAutoMovieAffordance = thwart(facing).affordance("thwart0");
      assert.equal(seat.kind, "seat");
      nearVector(seat.frame.translation, 0, 0.4, 1);
      nearVector(AutoMovieArchetypeFrame.axis(seat.frame, "y"), 0, 1, 0);
      nearVector(AutoMovieArchetypeFrame.axis(seat.frame, "z"), 0, 0, facing);
      near(seat.width, 0.9);
      near(seat.depth, 0.23);
    }
  });

  test("marks only an oar-working seat", (): void => {
    assert.equal(thwart(-1).affordance("thwart0").workingSeat, undefined);
    assert.equal(thwart(-1, true).affordance("thwart0").workingSeat, true);
  });
});
