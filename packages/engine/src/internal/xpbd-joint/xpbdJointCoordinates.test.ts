import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { XpbdWorldRuntime } from "../xpbd-world/XpbdWorldRuntime";
import { prepareReadXpbdJointCoordinate } from "./prepareReadXpbdJointCoordinate";
import { prepareReadXpbdJointDirections } from "./prepareReadXpbdJointDirections";
import { prepareReadXpbdJointRelation } from "./prepareReadXpbdJointRelation";
import { prepareReachesXpbdJointBound } from "./prepareReachesXpbdJointBound";
import { prepareXpbdJointAxes } from "./prepareXpbdJointAxes";
import { prepareXpbdJointChart } from "./prepareXpbdJointChart";
import { prepareXpbdJointTwistLimit } from "./prepareXpbdJointTwistLimit";

describe("XPBD joint coordinates", () => {
  it("binds a free axis in chart order and reads its chart coordinate", () => {
    const axis: IAutoMoviePhysicalJointAxis = makeAxis("x");
    const declared: IAutoMoviePhysicalJoint = {
      ...makeJoint(axis),
      order: ["y", "z", "x"],
    };
    const chart: AutoMovieEngineXpbdJoint.IChart | undefined =
      prepareXpbdJointChart(declared);
    assert(chart !== undefined);
    const bound: AutoMovieEngineXpbdJoint.IAxis = prepareXpbdJointAxes(declared)[0]!;
    const rotation: IAutoMovieQuaternion = chart.compose([0, 0, 0.5]);

    assert.equal(bound.declared, axis);
    assert.equal(bound.turn, 2);
    assert.deepEqual(bound.unit, { x: 1, y: 0, z: 0 });
    assert(Math.abs(bound.coordinate(rotation, chart.nearest(rotation))! - 0.5) < 1e-12);
    assert.equal(bound.coordinate(rotation, [0.1, -0.4, 0.25]), 0.25);
  });

  it("reads the same uncharted coordinate from either quaternion sign", () => {
    const axis: IAutoMoviePhysicalJointAxis = makeAxis("x");
    const joint: IAutoMoviePhysicalJoint = makeJoint(axis);
    const read: ReturnType<typeof prepareReadXpbdJointCoordinate> =
      prepareReadXpbdJointCoordinate(joint, axis, undefined);
    const positive: IAutoMovieQuaternion = {
      x: Math.sin(0.25),
      y: 0,
      z: 0,
      w: Math.cos(0.25),
    };
    const negative: IAutoMovieQuaternion = { x: -positive.x, y: 0, z: 0, w: -positive.w };

    assert.equal(prepareXpbdJointChart(joint), undefined);
    assert(Math.abs(read(positive, undefined)! - 0.5) < 1e-12);
    assert.equal(read(positive, undefined), read(negative, undefined));
  });

  it("activates the exact lower and upper bounds", () => {
    const reaches: ReturnType<typeof prepareReachesXpbdJointBound> =
      prepareReachesXpbdJointBound(makeAxis("z"));

    assert.equal(reaches(0), false);
    assert.equal(reaches(-1), true);
    assert.equal(reaches(1), true);
    assert.equal(reaches(-1.25), true);
  });
});

describe("XPBD joint frames", () => {
  it("completes one free direction to a right-handed basis", () => {
    const read: ReturnType<typeof prepareReadXpbdJointDirections> =
      prepareReadXpbdJointDirections(makeJoint(makeAxis("y")), undefined);

    assert.deepEqual(read(IDENTITY), [
      { x: 0, y: 1, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: -1 },
    ]);
  });

  it("reads the current child orientation through the bound frames", () => {
    const world: XpbdWorldRuntime = new XpbdWorldRuntime(
      {
        gravity: ORIGIN,
        bodies: [],
        colliders: [],
        joints: [],
        timestep: 1 / 60,
        allowedError: 0.001,
        contactFrequency: 30,
        adoptJoint: () => {
          throw new Error("The relation reads bare frames, not a joint");
        },
      },
      ORIGIN,
    );
    const parent: AutoMovieEngineXpbdBody = world.createBody(false, FRAME);
    const child: AutoMovieEngineXpbdBody = world.createBody(true, FRAME);
    const read: () => IAutoMovieQuaternion = prepareReadXpbdJointRelation({
      parent,
      child,
      parentFrame: () => FRAME,
      childFrame: () => FRAME,
    });
    assert.deepEqual(read(), IDENTITY);

    child.orientation = { x: 0, y: 0, z: 1, w: 0 };

    assert.deepEqual(read(), child.orientation);
  });

  it("clamps a declared clinical twist and leaves an absent limit unbound", () => {
    const limit: ReturnType<typeof prepareXpbdJointTwistLimit> =
      prepareXpbdJointTwistLimit({
        twistAxis: { x: 1, y: 0, z: 0 },
        swingAxis: { x: 0, y: 1, z: 0 },
        twist: { minimum: -0.4, maximum: 0.4 },
        swingU: { minimum: -1, maximum: 1 },
        swingV: { minimum: -1, maximum: 1 },
      });
    assert(limit !== undefined);
    assert.equal(prepareXpbdJointTwistLimit(undefined), undefined);
    const projected: IAutoMovieQuaternion = limit({
      x: Math.sin(0.5),
      y: 0,
      z: 0,
      w: Math.cos(0.5),
    });

    assert(Math.abs(2 * Math.atan2(projected.x, projected.w) - 0.4) < 1e-12);
  });
});

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const FRAME: IAutoMovieRigidTransform = { position: ORIGIN, rotation: IDENTITY };

function makeAxis(axis: IAutoMoviePhysicalJointAxis["axis"]): IAutoMoviePhysicalJointAxis {
  return {
    axis,
    minimum: -1,
    maximum: 1,
    stiffness: 0,
    damping: 0,
    maximumTorque: 1,
    channel: axis,
  };
}

function makeJoint(axis: IAutoMoviePhysicalJointAxis): IAutoMoviePhysicalJoint {
  return {
    id: "pivot",
    parent: "base",
    child: "link",
    parentFrame: FRAME,
    childFrame: FRAME,
    axes: [axis],
  };
}
