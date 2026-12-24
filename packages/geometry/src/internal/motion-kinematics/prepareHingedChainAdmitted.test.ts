import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometrySkeletonBonesOperations } from "../../operations/AutoMovieGeometrySkeletonBonesOperations";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAngleRange,
  IAutoMovieChainBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../operations/AutoMovieGeometryKinematicsOperations";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { ROM_TOLERANCE } from "../joint-rom/ROM_TOLERANCE";
import { prepareChainFitWorkspace } from "../motion-chain/prepareChainFitWorkspace";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

const AXES: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
const UPPER: IAutoMovieJointConstraint = {
  flexion: { min: -60, max: 110 },
  abduction: { min: -80, max: 80 },
  twist: { min: -90, max: 90 },
};
const HAND: IAutoMovieJointConstraint = {
  flexion: { min: -70, max: 70 },
  abduction: { min: -30, max: 30 },
  twist: null,
};

function bone(z: number): IAutoMovieTransform {
  return {
    translation: { x: 0, y: 0, z },
    rotation: AutoMovieGeometryQuaternion.identity(),
    scale: { x: 1, y: 1, z: 1 },
  };
}

/** Two unit bones along z, hinged about x, with the mid twist given. */
function chain(
  twist: IAutoMovieAngleRange | null,
  effectorRotation?: IAutoMovieQuaternion,
  upper: IAutoMovieJointConstraint = UPPER,
): AutoMovieGeometryMotionKinematics.ISeededChainFitWorkspace {
  const skeleton: IAutoMovieSkeleton = {
    id: "hinged-chain-admitted",
    bones: [
      { bone: "rightUpperArm", parent: null, rest: bone(0), constraint: upper },
      {
        bone: "rightLowerArm",
        parent: "rightUpperArm",
        rest: bone(1),
        constraint: { flexion: { min: 0, max: 145 }, abduction: null, twist },
      },
      {
        bone: "rightHand",
        parent: "rightLowerArm",
        rest: bone(1),
        constraint: HAND,
      },
    ],
  };
  return prepareChainFitWorkspace({
    skeleton,
    pose: { skeleton: skeleton.id, root: null, joints: [] },
    chain: {
      upper: "rightUpperArm",
      lower: "rightLowerArm",
      effector: "rightHand",
    },
    topology: indexSkeletonTopology(skeleton),
    jointAxes: {
      rightUpperArm: AXES,
      rightLowerArm:
        twist === null ? AXES : { ...AXES, twistPlacement: "distal" },
      rightHand: AXES,
    },
    ...(effectorRotation === undefined ? {} : { effectorRotation }),
  });
}

/** Metres and degrees the placed effector misses the request by. */
function miss(
  workspace: AutoMovieGeometryMotionKinematics.ISeededChainFitWorkspace,
  target: IAutoMovieVector3,
  swivel: number,
  branch: number,
): { distance: number; rotation: number } {
  const source: Omit<IAutoMovieFitChainToTargetProps, "target"> =
    workspace.chain.props;
  const placed: AutoMovieGeometryMotionKinematics.IHingedChainPlacement =
    workspace.placer.place({ ...source, target }, swivel, branch)!;
  const end: IAutoMovieChainBone = workspace.effector(placed.pose);
  return {
    distance: AutoMovieGeometryVector3.distance(end.worldPosition, target),
    rotation:
      source.effectorRotation === undefined
        ? 0
        : (AutoMovieGeometryQuaternion.angleAfterNormalize(
            end.worldRotation,
            source.effectorRotation,
          ) *
            180) /
          Math.PI,
  };
}

/**
 * An admitted swivel stands within the joints' allowance. Each of the root's three
 * angles swings the end, 1.55 m away at most, by that much, and each hinge turns it.
 */
function meets(of: { distance: number; rotation: number }): boolean {
  return of.distance < 3 * 1.55 * ROM_TOLERANCE * Math.PI / 180 && of.rotation < 5 * ROM_TOLERANCE;
}

/** A swept swivel counts only where no joint leaves its range at all. */
function meetsExactly(of: { distance: number; rotation: number }): boolean {
  return of.distance < 1e-9 && of.rotation < 1e-5;
}

function apart(a: number, b: number): number {
  const turn: number = a - b;
  return Math.abs(turn - 360 * Math.round(turn / 360));
}

const TARGETS: readonly IAutoMovieVector3[] = [
  { x: 0.9, y: 0, z: 1.2 },
  { x: 0, y: 1.2, z: 0.9 },
  { x: -0.6, y: 0.48, z: 1.296 },
  { x: 0.5, y: -0.9, z: -0.4 },
  { x: 0.2, y: 0.3, z: -1.5 },
];
const POLES: readonly IAutoMovieVector3[] = [
  { x: 0, y: 5, z: 0 },
  { x: -4, y: -1, z: 1 },
  { x: 1, y: 0.2, z: -3 },
];

/**
 * Every listed swivel meets the request, and no swivel of a dense sweep that
 * meets it lies nearer the pole.
 */
function holds(
  workspace: AutoMovieGeometryMotionKinematics.ISeededChainFitWorkspace,
): { admitted: number; refused: number } {
  const STEP: number = 2;
  const count: { admitted: number; refused: number } = {
    admitted: 0,
    refused: 0,
  };
  for (const target of TARGETS)
    for (const bend of POLES)
      for (const branch of workspace.placer.admitted({ target, bend })) {
        assert.equal(branch.refused === null, branch.seeds.length > 0);
        // The hinge's other sign stops on its legal shell short of the target.
        if (branch.shortfall > 1e-9) continue;
        let nearest: number = Infinity;
        for (let swivel: number = 0; swivel < 360; swivel += STEP)
          if (meetsExactly(miss(workspace, target, swivel, branch.branch)))
            nearest = Math.min(nearest, apart(swivel, branch.pole));
        if (branch.seeds.length === 0) {
          // An arc narrower than the sweep's step stays unseen, so only a met
          // swivel contradicts a refusal.
          assert.equal(nearest, Infinity);
          ++count.refused;
          continue;
        }
        ++count.admitted;
        const { swivel: first, admitted, feasible } = branch.seeds[0]!;
        const missed: { distance: number; rotation: number } = miss(
          workspace,
          target,
          first,
          branch.branch,
        );
        // The end's arc and the root's arc reported around the swivel hold it,
        // and what both hold meets the request.
        for (const arc of [admitted, feasible])
          if (arc !== undefined)
            assert.ok(arc.from <= first + 1e-9 && first <= arc.to + 1e-9);
        if (
          feasible !== undefined &&
          (admitted !== undefined ||
            workspace.chain.props.effectorRotation === undefined)
        ) {
          const from: number = Math.max(feasible.from, admitted?.from ?? -Infinity);
          const to: number = Math.min(feasible.to, admitted?.to ?? Infinity);
          assert.ok(
            meets(miss(workspace, target, (from + to) / 2, branch.branch)),
          );
        }
        assert.ok(
          meets(missed),
          JSON.stringify({ target, bend, branch, missed, nearest }),
        );
        assert.ok(
          apart(first, branch.pole) <= nearest + 1e-6,
          JSON.stringify({ target, bend, branch, missed, nearest }),
        );
      }
  return count;
}

describe("prepareHingedChainAdmitted", () => {
  test("turns the middle joint into the pole's half plane when no range stops it", () => {
    const free = chain(null, undefined, {
      flexion: { min: -180, max: 180 },
      abduction: { min: -90, max: 90 },
      twist: { min: -180, max: 180 },
    });
    for (const target of TARGETS)
      for (const bend of POLES) {
        const line = AutoMovieGeometryVector3.normalize(target);
        const branches = free.placer
          .admitted({ target, bend })
          .filter(({ shortfall }): boolean => shortfall < 1e-9);
        assert.ok(branches.length > 0);
        for (const { branch, seeds } of branches) {
          const { pose } = free.placer.place(
            { ...free.chain.props, target },
            seeds[0]!.swivel,
            branch,
          )!;
          const mid =
            free.chain.stage.readReference(pose)[BONE_INDEX.rightLowerArm]!
              .worldPosition;
          const plane = AutoMovieGeometryVector3.cross(line, bend);
          assert.ok(Math.abs(AutoMovieGeometryVector3.dot(mid, plane)) < 1e-9);
          const side = AutoMovieGeometryVector3.subtract(
            mid,
            AutoMovieGeometryVector3.scale(line, AutoMovieGeometryVector3.dot(mid, line)),
          );
          assert.ok(AutoMovieGeometryVector3.dot(side, bend) > 0);
        }
      }
  });

  test("takes the root's nearest admissible swivel", () => {
    const count = holds(chain(null));
    assert.ok(count.admitted > 0 && count.refused > 0);
  });

  test("keeps the root, the forearm's twist and the wrist in range together", () => {
    let admitted: number = 0;
    let refused: number = 0;
    for (const [axis, degrees] of [
      [AXES.abduction, 25],
      [AXES.flexion, 60],
      [AXES.twist, 100],
      [{ x: 0.6, y: 0, z: 0.8 }, 140],
    ] as const) {
      const count = holds(
        chain(
          { min: -80, max: 80 },
          AutoMovieGeometryQuaternion.prepareAxisAngle(axis)(degrees),
        ),
      );
      admitted += count.admitted;
      refused += count.refused;
    }
    assert.ok(admitted > 0 && refused > 0);
  });

  test("recovers the swivel of a posed chain whose end joint has one immobile axis", () => {
    const posed = chain(null);
    for (const [flexion, abduction, twist, bend, wrist, side] of [
      [20, 30, -15, 70, 25, 10],
      [-40, 10, 35, 110, -30, -20],
      [80, -45, 5, 40, 5, 25],
    ] as const) {
      const pose = {
        ...posed.chain.props.pose,
        joints: [
          { bone: "rightUpperArm" as const, flexion, abduction, twist },
          {
            bone: "rightLowerArm" as const,
            flexion: bend,
            abduction: null,
            twist: null,
          },
          {
            bone: "rightHand" as const,
            flexion: wrist,
            abduction: side,
            twist: null,
          },
        ],
      };
      const end = posed.chain.stage.readSource(pose)[BONE_INDEX.rightHand]!;
      const asked = chain(null, end.worldRotation);
      const listed = asked.placer.admitted({ target: end.worldPosition });
      const met = listed.flatMap(({ branch, seeds }) =>
        seeds.filter(({ swivel }): boolean =>
          meets(miss(asked, end.worldPosition, swivel, branch)),
        ),
      );
      assert.ok(met.length > 0);
    }
  });

  test("reports an unreachable target's excess length on every branch", () => {
    const branches = chain(null).placer.admitted({
      target: { x: 0, y: 0, z: 2.5 },
      bend: { x: 0, y: 1, z: 0 },
    });
    assert.ok(branches.length > 0);
    for (const { shortfall } of branches)
      assert.ok(Math.abs(shortfall - 0.5) < 1e-9);
  });
});
