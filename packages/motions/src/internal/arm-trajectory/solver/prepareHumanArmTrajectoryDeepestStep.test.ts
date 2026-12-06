import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { armTrajectoryReading } from "../../../../../../tooling/test-runner/src/support/motions/armTrajectoryReading";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmShapeBox } from "../../arm-shape/prepareHumanArmShapeBox";
import { ZERO } from "../../reference-frames/ZERO";
import { prepareHumanArmSweepHalfStepCarry } from "../clearance/prepareHumanArmSweepHalfStepCarry";
import type { IHumanArmTrajectoryLinksLink } from "../kinematics/IHumanArmTrajectoryLinksLink";
import { prepareHumanArmTrajectoryDeepestStep } from "./prepareHumanArmTrajectoryDeepestStep";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ALLOWANCE: number = 1 / 32;

test("reads a transformed hull near its face and edge and skips a clear chord", () => {
  const points: IAutoMovieVector3[] = [-1, 1].flatMap((x) =>
    [-1 / 16, 1 / 16].flatMap((y) =>
      [-1 / 16, 1 / 16].map((z) => ({ x, y, z })),
    ),
  );
  const bare: IAutoMoviePhysicalShapeHull = {
    id: "beam",
    material: "skin",
    kind: "hull",
    transform: {
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 1, y: 0, z: 0, w: 0 },
    },
    points,
  };
  const shape: IAutoMoviePhysicalShapeHull = {
    ...bare,
    hull: AutoMovieEnginePhysics.physicalShapeHull(bare),
  };
  const bounds: IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry = {
    centre: ZERO,
    radius: 0,
  };
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = {
    reach: { upper: 0, lower: 0, hand: 0 },
    parent: { position: ZERO, rotation: IDENTITY },
    tip: ZERO,
    surface: [],
    bounds: { upper: bounds, lower: bounds, hand: bounds },
    related: [],
    resting: [],
    colliders: [],
    shapes: [
      {
        bone: "chest",
        part: 0,
        pose: {
          position: { x: 5, y: 6, z: 7 },
          rotation: { x: 0, y: 0, z: 1, w: 0 },
        },
        shape,
        centre: world(ZERO),
        radius: Math.hypot(1, 1 / 16, 1 / 16),
        hullBox: prepareHumanArmShapeBox(shape),
      },
    ],
    body: [],
  };
  const context: Parameters<typeof prepareHumanArmTrajectoryDeepestStep>[0] = {
    ...armTrajectoryReading.context([], [[frame, frame]], [0, 1 / 30], false),
    allowed: () => ALLOWANCE,
  };
  const read = prepareHumanArmTrajectoryDeepestStep(context, 0, 0, 0)(
    0,
    1,
    prepareHumanArmSweepHalfStepCarry(context, 0, 0, 0, 0),
    prepareHumanArmSweepHalfStepCarry(context, 0, 0, 1, 0),
  );
  const link: IHumanArmTrajectoryLinksLink = {
    part: 0,
    owner: "hand",
    probes: [0],
    centre: world(ZERO),
    radius: 0,
    offset: 0,
    solids: [],
  };
  const cases: readonly [
    string,
    IAutoMovieVector3,
    IAutoMovieVector3,
    number?,
  ][] = [
    [
      "face",
      { x: 1 / 4, y: 5 / 64, z: 0 },
      { x: 5 / 16, y: 5 / 64, z: 0 },
      1 / 64,
    ],
    [
      "edge",
      { x: 65 / 64, y: 5 / 64, z: 0 },
      { x: 65 / 64, y: 5 / 64, z: 1 / 64 },
      Math.SQRT2 / 64,
    ],
    ["clear", { x: 1 / 4, y: 1 / 8, z: 0 }, { x: 5 / 16, y: 1 / 8, z: 0 }],
  ];
  for (const [name, from, to, expected] of cases) {
    const hit: ReturnType<typeof read> = read([placed(from), placed(to)], link);
    if (expected === undefined) assert.equal(hit, undefined, name);
    else assert.ok(hit !== undefined && nclose(hit.clear, expected, 1e-12), name);
  }
});

/** Apply the two fixture half-turns and translations to a hull-local point. */
function world({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: 4 - x, y: 4 + y, z: 10 - z };
}

function placed(
  local: IAutoMovieVector3,
): IAutoMovieMotionHumanArmGeometry.IPlaced {
  const point: IAutoMovieVector3 = world(local);
  return {
    probes: [[point, 0]],
    shoulder: point,
    elbow: point,
    upper: IDENTITY,
    lower: IDENTITY,
    wrist: point,
    hand: IDENTITY,
  };
}
