import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeChopsticks } from "./AutoMovieArchetypeChopsticks";

/** Each stick's 0.24 m length and 6 mm diameter, and the 12 degree travel. */
const LENGTH: number = 0.24;
const DIAMETER: number = 0.006;
const SPREAD: number = 12;

describe("AutoMovieArchetypeChopsticks", (): void => {
  test("lays the lower stick along +Z and holds it a third along its length", (): void => {
    const pair = AutoMovieArchetypeChopsticks.create();
    assert.ok(Math.abs(archetypeExtent(pair, "z", ["lower"]).size - LENGTH) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(pair, "y", ["lower"]).size - DIAMETER) <= 1e-12);
    assert.ok(Math.abs(pair.affordance("grip").frame.translation.z - LENGTH / 3) <= 1e-12);
  });

  test("closes the upper stick's tip onto the lower's beside it at the tips socket after the whole travel", (): void => {
    const pair = AutoMovieArchetypeChopsticks.create();
    const tips: IAutoMovieVector3 = pair.affordance("tips").frame.translation;
    const open: IAutoMovieVector3 = axisAt(pair, tips.z);
    assert.ok(open.y > DIAMETER, "rests open over the tips");
    const closed: IAutoMovieVector3 = axisAt(requireArchetypeFixture(pair.articulate({ pinch: SPREAD })), tips.z);
    assert.ok(Math.abs(closed.y - tips.y) <= 1e-9, "level with the lower stick's axis");
    assert.ok(Math.abs(closed.x - DIAMETER) <= 1e-9, "one diameter across, touching it");
  });

  test("gives the index pad a contact on the upper stick's surface a third along, riding the pinch hinge", (): void => {
    const pair = AutoMovieArchetypeChopsticks.create();
    const index = pair.affordance("index");
    assert.equal(index.rides, "pinch");
    const hinge = pair.affordance("pinch");
    assert.ok(hinge.kind === "hinge" && hinge.travel !== undefined, "the ridden hinge declares its travel");
    const at: IAutoMovieVector3 = index.frame.translation;
    const upper = pair.shapes().find((shape): boolean => shape.id === "upper");
    assert.ok(upper !== undefined);
    const along: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(upper.transform.rotation, { x: 0, y: 1, z: 0 });
    // A third along the stick is a sixth of its length from its middle.
    const station: number = AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(at, upper.transform.position), along);
    assert.ok(Math.abs(Math.abs(station) - LENGTH / 6) <= 1e-9, `a third along the upper stick: ${station}`);
    const axis: IAutoMovieVector3 = axisAt(pair, at.z);
    assert.ok(Math.abs(AutoMovieGeometryVector3.distance(at, axis) - DIAMETER / 2) <= 1e-9, "on the upper stick's surface");
    assert.ok(at.x > axis.x, "on the side away from the lower stick");
  });
});

/** The upper stick's axis point at a Z, from its posed collider. */
function axisAt(pair: AutoMovieArchetype<AutoMovieArchetypeChopsticks.Affordance, string>, z: number): IAutoMovieVector3 {
  const upper = pair.shapes().find((shape): boolean => shape.id === "upper");
  assert.ok(upper !== undefined);
  const along: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(upper.transform.rotation, { x: 0, y: 1, z: 0 });
  return AutoMovieGeometryVector3.addScaled(upper.transform.position, along, (z - upper.transform.position.z) / along.z);
}
