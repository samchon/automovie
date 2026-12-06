import { AutoMovieEnginePhysics, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeGoal } from "../../sport/AutoMovieArchetypeGoal";
import { GOAL_BUILD_UNITS } from "./GOAL_BUILD_UNITS";
import { buildBasketballHoop } from "./buildBasketballHoop";

/** FIBA Official Basketball Rules, Basketball Equipment: the ring 3.05 m up, 450 to 459 mm inside, 151 mm off the board; the board 1.80 by 1.05 m, its bottom 2.90 m up. */
const D = { height: 3.05, ring: 0.45, bar: 0.016, offset: 0.151, width: 1.8, board: 1.05, thickness: 0.03 };
const AT_REST: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

function hoop(d: Partial<Record<AutoMovieArchetypeGoal.Dimension, number>> = D) {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeGoal.Affordance, AutoMovieArchetypeGoal.Dimension>({
    material: "composite",
    acoustic: "metal",
    name: "hoop",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeGoal.Dimension>("goal", GOAL_BUILD_UNITS, undefined),
  });
  buildBasketballHoop(builder, d);
  return builder.build(1);
}

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

function nearestRing(rings: readonly IAutoMoviePhysicalShape[]): (a: IAutoMovieVector3, b: IAutoMovieVector3) => number {
  const queries = rings.map((shape) => AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape));
  return (a, b) => Math.min(...queries.map((query): number => query(AT_REST, a, b).distance));
}

describe("buildBasketballHoop", (): void => {
  test("publishes the opening's centre and clear radius from the modelled ring tubes, for each ring size", (): void => {
    for (const ring of [0.45, 0.459]) {
      const model = hoop({ ...D, ring });
      const rings = model.shapes().filter((shape) => shape.id.startsWith("ring-"));
      assert.equal(rings.length, 16);
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.create(0, D.height - D.bar / 2, D.offset + ring / 2);
      const opening = model.affordance("rimOpening");
      assert.equal(opening.kind, "circular-aperture");
      assert(opening.radius !== undefined, "opening radius");
      near(nearestRing(rings)(centre, centre), ring / 2, `${ring} clear radius from the tubes`);
      near(opening.radius, ring / 2, `${ring} published radius`);
      near(AutoMovieEngineVector3.distance(opening.frame.translation, centre), 0, `${ring} centre`);
      const normal = AutoMovieEngineQuaternion.rotateVector(opening.frame.rotation, AutoMovieEngineVector3.create(0, 1, 0));
      near(normal.y, 1, `${ring} opening faces up`);
    }
  });

  test("lets a whole ball through the centre but sends a near-edge crossing into the front tube", (): void => {
    const model = hoop();
    const nearest = nearestRing(model.shapes().filter((shape) => shape.id.startsWith("ring-")));
    // FIBA size 7: 750 to 770 mm round; the largest ball.
    const ball: number = 0.77 / (2 * Math.PI);
    const centre = { x: 0, y: D.height - D.bar / 2, z: D.offset + D.ring / 2 };
    function clearance(z: number): number {
      return nearest({ x: 0, y: centre.y + 0.5, z }, { x: 0, y: centre.y - 0.5, z }) - ball;
    }
    assert(clearance(centre.z) > 0, "clear through the centre");
    const edge: number = D.ring / 2 - ball + 0.005;
    assert(clearance(centre.z + edge) < 0, "the near-edge crossing hits metal");
  });

  test("hangs the ring off the board on its bracket, the board's bottom 0.15 m under the ring", (): void => {
    const model = hoop();
    near(archetypeExtent(model, "y", ["backboard"]).low, D.height - 0.15, "board bottom");
    near(archetypeExtent(model, "y", ["backboard"]).size, D.board, "board height");
    near(archetypeExtent(model, "x", ["backboard"]).size, D.width, "board width");
    near(archetypeExtent(model, "z", ["backboard"]).high, 0, "board face at z = 0");
    near(archetypeExtent(model, "y", ["ring-1", "ring-9"]).high, D.height, "ring top at the rim height");
    const board = model.affordance("board");
    assert.equal(board.kind, "surface");
    assert.equal(board.width, D.width);
  });

  test("grips the rim by its front tube and the tubes two round either side, each on its tube's axis", (): void => {
    const model = hoop();
    const radius: number = D.ring / 2 + D.bar / 2;
    const step: number = (2 * Math.PI) / 16;
    for (const [id, k] of [["rim", 0], ["rimLeft", 2], ["rimRight", -2]] satisfies ["rim" | "rimLeft" | "rimRight", number][]) {
      const grip = model.affordance(id);
      assert.equal(grip.kind, "bar");
      assert.equal(grip.grip, "hook");
      near(grip.frame.translation.x, radius * Math.sin(k * step), `${id} across`);
      near(grip.frame.translation.z, D.offset + D.ring / 2 + radius * Math.cos(k * step), `${id} along`);
      assert(grip.length !== undefined, `${id} length`);
      near(grip.length, 2 * radius * Math.tan(step / 2), `${id} a tube long`);
    }
  });
});
