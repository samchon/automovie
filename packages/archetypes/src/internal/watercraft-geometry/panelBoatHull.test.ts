import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";
import { BOAT_RECIPE_UNITS } from "./BOAT_RECIPE_UNITS";
import { panelBoatHull } from "./panelBoatHull";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

/** The one panel built from `from` to `to` between a bottom of -0.1 and a gunwale of 0.4. */
function panel(from: IAutoMovieVector3, to: IAutoMovieVector3): IAutoMovieModelPart {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeBoat.Affordance, AutoMovieArchetypeBoat.Dimension>({
    id: "boat",
    name: "rowboat",
    material: "composite",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBoat.Dimension>("boat", BOAT_RECIPE_UNITS, undefined),
  });
  panelBoatHull(builder, "side", from, to, -0.1, 0.4);
  const part: IAutoMovieModelPart | undefined = builder.build(100).parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === "side",
  );
  assert.ok(part !== undefined, "the panel is built");
  return part;
}

describe("panelBoatHull", (): void => {
  test("spans a 3-4-5 foot run, gunwale over bottom, centred between its ends", (): void => {
    const { geometry, transform } = panel({ x: 0.2, y: 9, z: -1 }, { x: 0.8, y: -9, z: -0.2 });
    assert.ok(geometry.type === "primitive" && geometry.shape.type === "box", "the panel is a box");
    assert.ok(transform !== null, "the panel is placed");
    near(geometry.shape.width, 0.025);
    near(geometry.shape.height, 0.5);
    near(geometry.shape.depth, 1);
    near(transform.translation.x, 0.5);
    near(transform.translation.y, 0.15);
    near(transform.translation.z, -0.6);
  });

  test("turns its length about +Y onto the foot's direction, the ends' heights ignored", (): void => {
    const { transform } = panel({ x: 0.2, y: 9, z: -1 }, { x: 0.8, y: -9, z: -0.2 });
    assert.ok(transform !== null, "the panel is placed");
    const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(transform.rotation, { x: 0, y: 0, z: 1 });
    near(along.x, 0.6);
    near(along.y, 0);
    near(along.z, 0.8);
    // A half-turn's half-angle: cos 0.8 rotation is sqrt(0.9) about the vertical.
    near(transform.rotation.y, Math.sqrt(0.1));
    near(transform.rotation.w, Math.sqrt(0.9));
  });
});
