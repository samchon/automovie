import type { IAutoMovieRigSolid, IAutoMovieStagedMotion } from "@automovie/interface";
import { AutoMoviePhysicsClearanceReading } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playStated } from "../test/playStated";
import { createBlockRig } from "../test/trial/createBlockRig";
import type { ISolidUnit } from "./ISolidUnit";
import { placeUnits } from "./placeUnits";
import { prepareShapes } from "./prepareShapes";

const HALF: number = 0.1;
const block = (id: string) => createBlockRig({ id, half: { x: HALF, y: HALF, z: HALF }, mass: 1, sites: [] });

/** A closed four-sided cone of a metre, whose triangles need a search tree. */
const CONE: IAutoMovieRigSolid = {
  kind: "mesh", id: "cone", material: "steel", closed: true,
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  positions: Float64Array.of(0, 1, 0, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5, -0.5, 0, 0.5),
  indices: Uint32Array.of(0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 1, 3, 2, 1, 4, 3),
};

/** A box goes along a cone, with its middle some metres beside the axis of it. */
function pass(beside: number): IAutoMovieStagedMotion {
  return playStated({
    end: 2, statements: [],
    bodies: [
      { id: "cone", rig: block("cone"), fixed: true },
      { id: "runner", rig: block("runner"), place: [[-1, 1], 0.1, beside] },
    ],
  }).motion;
}

/** The units of both bodies, which count how often their solids are taken. */
function unitsOf(): { readonly units: readonly ISolidUnit[]; readonly taken: () => number } {
  let taken: number = 0;
  const box: readonly IAutoMovieRigSolid[] = block("runner").links[0]!.solids;
  return {
    taken: () => taken,
    units: [[CONE], box].map((solids, body): ISolidUnit => ({
      body, link: 0, numbers: [0],
      get solids() {
        ++taken;
        return solids;
      },
    })),
  };
}

/** Distance of both units at a second. */
function distanceAt(placed: ReturnType<typeof placeUnits>, second: number): number {
  const places: Float64Array = new Float64Array(7 * placed.bodies.links.length);
  placed.place(second, "right", places);
  const read = AutoMoviePhysicsClearanceReading.read({
    bodies: placed.bodies, places, pairs: [{ type: "apart", a: placed.slots[0]!, b: placed.slots[1]!, gap: Infinity }],
  });
  assert.ok(read.success);
  return read.value[0]!.distance;
}

describe("prepareShapes", (): void => {
  test("the solids of a unit are taken once for all movements, times and carriers", (): void => {
    const { taken, units } = unitsOf();
    const shapes = prepareShapes();
    for (const beside of [0.8, 0.9, 1.5]) {
      const motion: IAutoMovieStagedMotion = pass(beside);
      for (const interval of [motion.interval, { start: 0.5, end: 1 }]) placeUnits(motion, units, interval, shapes);
      placeUnits(motion, [units[1]!], motion.interval, shapes);
    }
    assert.equal(taken(), units.length);
  });

  test("a unit placed from what is known stands and measures as one that is prepared anew", (): void => {
    const shapes = prepareShapes();
    const { units } = unitsOf();
    const found: number[] = [];
    for (const beside of [0.8, 0.9, 1.5]) {
      const motion: IAutoMovieStagedMotion = pass(beside);
      const [kept, fresh] = [placeUnits(motion, units, motion.interval, shapes), placeUnits(motion, units, motion.interval)];
      assert.deepEqual(kept.bodies, fresh.bodies);
      for (const second of [0, 1, 1.6]) assert.equal(distanceAt(kept, second), distanceAt(fresh, second));
      found.push(distanceAt(kept, 1));
    }
    // The side of the cone rises by two over one, and the near lower edge of the box stands on the ground beside it.
    for (const [index, beside] of [0.8, 0.9, 1.5].entries())
      assert.ok(Math.abs(found[index]! - (beside - HALF - 0.5)) < 1e-6, `${found[index]}`);
  });

  test("another unit of the same solids is prepared on its own", (): void => {
    const { shapeOf } = prepareShapes();
    const [one, other] = [unitsOf().units[1]!, unitsOf().units[1]!];
    assert.equal(shapeOf(one), shapeOf(one));
    assert.notEqual(shapeOf(one), shapeOf(other));
    assert.deepEqual(shapeOf(one), shapeOf(other));
  });
});
