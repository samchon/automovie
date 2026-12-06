import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clearHumanLimbGoal } from "./clearHumanLimbGoal";

/** The clearance asked, metres. */
const CLEARANCE: number = 0.05;

const IDENTITY: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();

const LOCAL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: IDENTITY,
};

/** Where the grown segment stands. */
const AT: IAutoMovieRigidTransform = {
  position: { x: 0, y: 1, z: 0 },
  rotation: IDENTITY,
};

/** A sphere, a box and a hull around the segment's origin. */
const SHAPES: IAutoMoviePhysicalShape[] = [
  { id: "s", material: "m", transform: LOCAL, kind: "sphere", radius: 0.1 },
  {
    id: "b",
    material: "m",
    transform: LOCAL,
    kind: "box",
    halfExtents: { x: 0.2, y: 0.1, z: 0.05 },
  },
  {
    id: "h",
    material: "m",
    transform: LOCAL,
    kind: "hull",
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 0.3, y: 0, z: 0 },
      { x: 0, y: 0.2, z: 0 },
      { x: 0, y: 0, z: 0.1 },
    ],
  },
];

/** World points around the shapes, each clear of every grown shape. */
const PROBES: readonly IAutoMovieVector3[] = [
  { x: 0.6, y: 1, z: 0 },
  { x: 0, y: 1.5, z: 0 },
  { x: 0.3, y: 1.3, z: 0.4 },
  { x: -0.4, y: 0.7, z: -0.3 },
];

/** A millimetre ball measuring a shape's distance at each probe. */
const PROBE: IAutoMoviePhysicalShape = {
  id: "p",
  material: "m",
  transform: LOCAL,
  kind: "sphere",
  radius: 0.001,
};

describe("clearHumanLimbGoal", () => {
  const placed: IAutoMovieMotionHumanColliders.IPlaced = {
    bone: "chest",
    pose: AT,
    shapes: SHAPES,
  };
  const bare: IAutoMovieHumanLimbGoal = {
    point: { x: 0, y: 0, z: 0 },
    bend: { x: 0, y: 0, z: 0 },
    clear: [placed],
  };

  test("returns a goal's set by identity without a clearance", () => {
    assert.equal(clearHumanLimbGoal(bare), bare.clear);
  });

  test("grows each kept solid by the clearance", () => {
    const grown: IAutoMovieMotionHumanColliders.IPlaced = clearHumanLimbGoal({
      ...bare,
      clearance: CLEARANCE,
    })[0]!;
    // How much nearer each probe lies to the grown shape than to the shape.
    const falls: number[][] = SHAPES.map((shape: IAutoMoviePhysicalShape, index: number) => {
      const before = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(shape, PROBE);
      const after = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
        grown.shapes[index]!,
        PROBE,
      );
      return PROBES.map((position: IAutoMovieVector3): number => {
        const pose: IAutoMovieRigidTransform = { position, rotation: IDENTITY };
        return before(AT, pose) - after(AT, pose);
      });
    });
    // A ball's sum with a ball is the radii's sum.
    for (const fall of falls[0]!) assert.ok(nclose(fall, CLEARANCE), `${fall}`);
    // A grown box or hull contains the shape's sum with the clearance's ball.
    for (const shape of falls.slice(1))
      for (const fall of shape) assert.ok(fall >= CLEARANCE - 1e-9, `${fall}`);
  });
});
