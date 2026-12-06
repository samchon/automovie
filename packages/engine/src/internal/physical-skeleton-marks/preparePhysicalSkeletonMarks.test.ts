import type {
  IAutoMovieMark,
  IAutoMovieMarkSkeleton,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSegmentState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalSkeletonMarks } from "./preparePhysicalSkeletonMarks";

const REST: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function segment(bone: string): IAutoMoviePhysicalSegment {
  return {
    bone,
    neutral: REST,
    mass: 1,
    centerOfMass: { x: 0, y: 0, z: 0 },
    inertia: { x: 1, y: 1, z: 1 },
    inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
    shapes: [],
  };
}

function joint(parent: string, child: string): IAutoMoviePhysicalJoint {
  return { id: child, parent, child, parentFrame: REST, childFrame: REST, axes: [] };
}

function state(x: number, y: number, z: number): IAutoMoviePhysicalSegmentState {
  return {
    position: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    velocity: { x: 0, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
  };
}

const BODIES: IAutoMovieMarkSkeleton.IProps["bodies"] = [
  {
    id: "hero",
    profile: {
      id: "arm",
      mass: 2,
      centerOfMass: { x: 0, y: 0, z: 0 },
      segments: [segment("upper"), segment("lower")],
      joints: [joint("upper", "lower")],
      materials: [],
      provenance: "unit",
    },
  },
];

describe("preparePhysicalSkeletonMarks", () => {
  test("draws each joint as a bone from its parent and each segment as a point", () => {
    const marks: IAutoMovieMark[] = preparePhysicalSkeletonMarks(BODIES)({
      time: 0,
      bodies: { hero: { upper: state(0, 1, 0), lower: state(0, 0.5, 0.25) } },
    });
    assert.deepEqual(
      marks.map((m: IAutoMovieMark) => [m.path, m.kind, m.shape]),
      [
        ["hero/lower/bone", "bone", { type: "segments", points: [0, 1, 0, 0, 0.5, 0.25] }],
        ["hero/upper/joint", "joint", { type: "points", points: [0, 1, 0] }],
        ["hero/lower/joint", "joint", { type: "points", points: [0, 0.5, 0.25] }],
      ],
    );
  });

  test("refuses a frame missing a drawn segment", () => {
    const draw = preparePhysicalSkeletonMarks(BODIES);
    assert.throws(
      () => draw({ time: 0, bodies: { hero: { upper: state(0, 1, 0) } } }),
      /the frame has no segment hero\/lower/,
    );
  });
});
