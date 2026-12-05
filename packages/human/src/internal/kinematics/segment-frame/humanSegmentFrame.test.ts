import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSegmentFrameAbout } from "./humanSegmentFrameAbout";
import { humanSegmentFrameCardanZXY } from "./humanSegmentFrameCardanZXY";
import { humanSegmentFrameChain } from "./humanSegmentFrameChain";
import { humanSegmentFrameColumns } from "./humanSegmentFrameColumns";
import { humanSegmentFrameCompose } from "./humanSegmentFrameCompose";
import { humanSegmentFrameEulerYXY } from "./humanSegmentFrameEulerYXY";
import { humanSegmentFrameFemur } from "./humanSegmentFrameFemur";
import { humanSegmentFrameForearm } from "./humanSegmentFrameForearm";
import { humanSegmentFrameFromXY } from "./humanSegmentFrameFromXY";
import { humanSegmentFrameFromYX } from "./humanSegmentFrameFromYX";
import { humanSegmentFrameFromYZ } from "./humanSegmentFrameFromYZ";
import { humanSegmentFrameHumerus } from "./humanSegmentFrameHumerus";
import { humanSegmentFrameInverse } from "./humanSegmentFrameInverse";
import { humanSegmentFrameMatrix } from "./humanSegmentFrameMatrix";
import { humanSegmentFrameMid } from "./humanSegmentFrameMid";
import { humanSegmentFrameMirror } from "./humanSegmentFrameMirror";
import { humanSegmentFrameMultiply } from "./humanSegmentFrameMultiply";
import { humanSegmentFrameMultiplyVector } from "./humanSegmentFrameMultiplyVector";
import { humanSegmentFrameParallel } from "./humanSegmentFrameParallel";
import { humanSegmentFramePerpendicular } from "./humanSegmentFramePerpendicular";
import { humanSegmentFrameRelative } from "./humanSegmentFrameRelative";
import { humanSegmentFrameToLocal } from "./humanSegmentFrameToLocal";
import { humanSegmentFrameToLocalDirection } from "./humanSegmentFrameToLocalDirection";
import { humanSegmentFrameToWorld } from "./humanSegmentFrameToWorld";
import { humanSegmentFrameToWorldDirection } from "./humanSegmentFrameToWorldDirection";
import { humanSegmentFrameTranspose } from "./humanSegmentFrameTranspose";
import { humanSegmentFrameUnit } from "./humanSegmentFrameUnit";
import { humanSegmentFrameWorld } from "./humanSegmentFrameWorld";

const TOLERANCE: number = 1e-12;
const PARENT: IAutoMovieHumanSegmentFrame = {
  origin: [10, 20, 30],
  axes: [
    [0, 1, 0],
    [-1, 0, 0],
    [0, 0, 1],
  ],
};
const CHILD_LOCAL: IAutoMovieHumanSegmentFrame = {
  origin: [2, 3, 5],
  axes: [
    [1, 0, 0],
    [0, 0, 1],
    [0, -1, 0],
  ],
};
const CHILD_WORLD: IAutoMovieHumanSegmentFrame = {
  origin: [7, 22, 35],
  axes: [
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 0],
  ],
};
const PARENT_ROTATION: AutoMovieMatrix3Tuple = [
  [0, -1, 0],
  [1, 0, 0],
  [0, 0, 1],
];
const CHILD_ROTATION: AutoMovieMatrix3Tuple = [
  [1, 0, 0],
  [0, 0, -1],
  [0, 1, 0],
];
const IDENTITY: AutoMovieMatrix3Tuple = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

describe("segment frame basis", () => {
  test("normalizes and projects a reference onto the normal plane", () => {
    const u: AutoMovieVector3Tuple = [3, -4, 12];
    const v: AutoMovieVector3Tuple = [-2, 5, 1];
    assert.deepEqual(AutoMovieEngineSolidVector.add(u, v), [1, 1, 13]);
    assert.deepEqual(AutoMovieEngineSolidVector.sub(u, v), [5, -9, 11]);
    assert.deepEqual(humanSegmentFrameMid(u, v), [0.5, 0.5, 6.5]);
    assert.deepEqual(AutoMovieEngineSolidVector.scale(u, -2), [-6, 8, -24]);
    assert.equal(AutoMovieEngineSolidVector.dot(u, v), -14);
    assert.deepEqual(AutoMovieEngineSolidVector.cross(u, v), [-64, -27, 7]);
    near(humanSegmentFrameUnit(u), [3 / 13, -4 / 13, 12 / 13]);
    near(humanSegmentFramePerpendicular(u, [0, 0, 1]), [3 / 5, -4 / 5, 0]);
    assert.throws(() => humanSegmentFrameUnit([0, 0, 0]), /axis has no direction/);
    assert.throws(
      () => humanSegmentFramePerpendicular([0, 0, -4], [0, 0, 1]),
      /axis has no direction/,
    );
  });

  test("keeps the primary axis when the secondary reference is oblique", () => {
    const origin: AutoMovieVector3Tuple = [2, -1, 4];
    const expected: IAutoMovieHumanSegmentFrame = { origin, axes: CHILD_WORLD.axes };
    nearFrame(humanSegmentFrameFromXY(origin, [0, 3, 0], [0, 4, 5]), expected);
    nearFrame(humanSegmentFrameFromYX(origin, [0, 0, 3], [0, 5, 4]), expected);
    nearFrame(humanSegmentFrameFromYZ(origin, [0, 0, 3], [5, 0, 4]), expected);
  });

  test("places a parallel basis without borrowing its axis storage", () => {
    const origin: AutoMovieVector3Tuple = [2, -1, 4];
    const placed: IAutoMovieHumanSegmentFrame = humanSegmentFrameParallel(origin, PARENT);
    nearFrame(placed, { origin, axes: PARENT.axes });
    placed.axes[0][1] = -1;
    assert.deepEqual(PARENT.axes[0], [0, 1, 0]);
  });

  test("uses joint centers and paired landmarks to orient the limb frames", () => {
    const shoulder: AutoMovieVector3Tuple = [2, 5, 3];
    const lateralElbow: AutoMovieVector3Tuple = [2, 1, 1];
    const medialElbow: AutoMovieVector3Tuple = [2, 1, 5];
    const upperAxes: IAutoMovieHumanSegmentFrame["axes"] = [
      [-1, 0, 0],
      [0, 1, 0],
      [0, 0, -1],
    ];
    nearFrame(humanSegmentFrameHumerus(shoulder, lateralElbow, medialElbow), {
      origin: shoulder,
      axes: upperAxes,
    });
    nearFrame(humanSegmentFrameFemur(shoulder, lateralElbow, medialElbow), {
      origin: shoulder,
      axes: upperAxes,
    });

    const elbow: AutoMovieVector3Tuple = [2, 1, 3];
    nearFrame(
      humanSegmentFrameForearm(elbow, [2, -3, 3], [2, -3, 5], lateralElbow, medialElbow),
      { origin: elbow, axes: IDENTITY },
    );
  });
});

describe("segment frame placement", () => {
  test("applies translation only to points and stores basis vectors as matrix columns", () => {
    assert.deepEqual(humanSegmentFrameMatrix(PARENT), PARENT_ROTATION);
    assert.deepEqual(humanSegmentFrameColumns(PARENT.origin, PARENT_ROTATION), PARENT);
    assert.deepEqual(humanSegmentFrameToWorld(PARENT, [2, 3, 5]), [7, 22, 35]);
    assert.deepEqual(humanSegmentFrameToLocal(PARENT, [7, 22, 35]), [2, 3, 5]);
    assert.deepEqual(humanSegmentFrameToWorldDirection(PARENT, [2, 3, 5]), [-3, 2, 5]);
    assert.deepEqual(humanSegmentFrameToLocalDirection(PARENT, [-3, 2, 5]), [2, 3, 5]);
    assert.deepEqual(humanSegmentFrameMultiplyVector(PARENT_ROTATION, [2, 3, 5]), [
      -3, 2, 5,
    ]);
  });

  test("composes noncommuting rotations and reverses the translation in the inverse frame", () => {
    nearFrame(humanSegmentFrameCompose(PARENT, CHILD_LOCAL), CHILD_WORLD);
    assert.deepEqual(humanSegmentFrameRelative(PARENT, CHILD_WORLD), {
      offset: CHILD_LOCAL.origin,
      rotation: CHILD_ROTATION,
    });
    assert.deepEqual(humanSegmentFrameMultiply(PARENT_ROTATION, CHILD_ROTATION), [
      [0, 0, 1],
      [1, 0, 0],
      [0, 1, 0],
    ]);
    const transposed: AutoMovieMatrix3Tuple = [
      [0, 1, 0],
      [-1, 0, 0],
      [0, 0, 1],
    ];
    assert.deepEqual(humanSegmentFrameTranspose(PARENT_ROTATION), transposed);
    nearFrame(humanSegmentFrameInverse(PARENT), {
      origin: [-20, 10, -30],
      axes: PARENT_ROTATION,
    });
  });

  test("reflects the origin and keeps a right-handed limb basis", () => {
    nearFrame(humanSegmentFrameMirror(CHILD_WORLD), {
      origin: [7, 22, -35],
      axes: [
        [0, 1, 0],
        [0, 0, -1],
        [-1, 0, 0],
      ],
    });
  });

  test("reads parent-relative joints and refuses child-first input", () => {
    const root = { name: "root", parent: null, frame: PARENT };
    const child = { name: "child", parent: "root", frame: CHILD_WORLD };
    assert.deepEqual(humanSegmentFrameChain([root, child]), joints());
    assert.throws(
      () => humanSegmentFrameChain([child, root]),
      /Segment child precedes its parent root/,
    );
  });

  test("keeps reference rotations for omitted joints and replaces an explicit rotation", () => {
    const source: IAutoMovieHumanSegmentJoint[] = joints();
    const reference = humanSegmentFrameWorld(source, () => undefined);
    nearFrame(reference.get("root")!, PARENT);
    nearFrame(reference.get("child")!, CHILD_WORLD);

    const posed = humanSegmentFrameWorld(source, (name) =>
      name === "child" ? IDENTITY : undefined,
    );
    nearFrame(posed.get("child")!, {
      origin: CHILD_WORLD.origin,
      axes: PARENT.axes,
    });
    assert.throws(
      () => humanSegmentFrameWorld([source[1]!, source[0]!], () => undefined),
      /Joint child precedes its parent root/,
    );
  });
});

describe("segment clinical rotations", () => {
  test("forms right-handed quarter turns around each coordinate axis", () => {
    const expected: readonly AutoMovieMatrix3Tuple[] = [
      CHILD_ROTATION,
      [
        [0, 0, 1],
        [0, 1, 0],
        [-1, 0, 0],
      ],
      PARENT_ROTATION,
    ];
    for (const axis of [0, 1, 2] as const)
      nearAxes(humanSegmentFrameAbout(axis, Math.PI / 2), expected[axis]!);
  });

  test("reads ZXY angles in order and clamps interpolation drift at a right angle", () => {
    // Product Rz(90) Rx(30) Ry(-90), with angles in degrees.
    const c: number = Math.sqrt(3) / 2;
    near(
      humanSegmentFrameCardanZXY([
        [0.5, -c, 0],
        [0, 0, -1],
        [c, 0.5, 0],
      ]),
      [Math.PI / 2, Math.PI / 6, -Math.PI / 2],
    );
    const quarterTurn: AutoMovieMatrix3Tuple = [
      [1, 0, 0],
      [0, 0, -1],
      [0, 1 + Number.EPSILON, 0],
    ];
    assert.equal(humanSegmentFrameCardanZXY(quarterTurn)[1], Math.PI / 2);
  });

  test("reads negative shoulder elevation in the YXY convention", () => {
    // Product Ry(90) Rx(-60) Ry(-90), with angles in degrees.
    const s: number = Math.sqrt(3) / 2;
    near(
      humanSegmentFrameEulerYXY([
        [0.5, -s, 0],
        [s, 0.5, 0],
        [0, 0, 1],
      ]),
      [Math.PI / 2, -Math.PI / 3, -Math.PI / 2],
    );
  });
});

function joints(): IAutoMovieHumanSegmentJoint[] {
  return [
    {
      name: "root",
      parent: null,
      offset: PARENT.origin,
      rotation: PARENT_ROTATION,
    },
    {
      name: "child",
      parent: "root",
      offset: CHILD_LOCAL.origin,
      rotation: CHILD_ROTATION,
    },
  ];
}

function nearFrame(
  actual: IAutoMovieHumanSegmentFrame,
  expected: IAutoMovieHumanSegmentFrame,
): void {
  near(actual.origin, expected.origin);
  nearAxes(actual.axes, expected.axes);
}

function nearAxes(
  actual: AutoMovieMatrix3Tuple,
  expected: AutoMovieMatrix3Tuple,
): void {
  for (const axis of [0, 1, 2] as const) near(actual[axis], expected[axis]);
}

function near(actual: AutoMovieVector3Tuple, expected: AutoMovieVector3Tuple): void {
  for (const axis of [0, 1, 2] as const)
    assert(
      Math.abs(actual[axis] - expected[axis]) <= TOLERANCE,
      `${actual} is not within ${TOLERANCE} of ${expected}`,
    );
}
