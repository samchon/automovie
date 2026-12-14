import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSkeletonTopology,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareSkeletonPoseResolution } from "../kinematics/forward-kinematics/prepareSkeletonPoseResolution";
import { plantingPrepareChainConstants } from "../motion-planting/plantingPrepareChainConstants";
import { plantingPreparePlaceChainPlant } from "../motion-planting/plantingPreparePlaceChainPlant";
import type { ILimbOptions } from "./prepare-chain-fit/ILimbOptions";
import { prepareChainBoneDemand } from "./prepareChainBoneDemand";
import { prepareChainFitWorkspace } from "./prepareChainFitWorkspace";
import { prepareSeededChainFitLimb } from "./prepareSeededChainFitLimb";
import { prepareSolveChainFit } from "./prepareSolveChainFit";

/** Reads of the rig and its clinical tables, and frame demands and maps. */
interface ICounts {
  skeleton: number;
  axes: number;
  demands: number;
  maps: number;
}

const ARM: IAutoMoviePlantChain = {
  upper: "rightUpperArm",
  lower: "rightLowerArm",
  effector: "rightHand",
};

describe("prepareSeededChainFitLimb", () => {
  test("resolves no rig constant, bone demand or joint axis per call", () => {
    const rig: IRig = prepareRig();
    const limb = prepareSeededChainFitLimb(rig.limb(ARM), rig.resolution);
    const oneShot = (pose: IAutoMoviePose, options: ILimbOptions) =>
      prepareChainFitWorkspace(
        rig.request(ARM, pose, options),
        undefined,
        rig.resolution,
        () => rig.plant(ARM, pose),
      );
    rig.reset();
    const cases: readonly [IAutoMoviePose, ILimbOptions][] = CASES.map(
      ([pose, options]): [IAutoMoviePose, ILimbOptions] => [
        posed(pose),
        options,
      ],
    );
    // Repeated, reversed and interleaved order.
    for (const [pose, options] of [...cases, ...cases.slice().reverse()]) {
      const workspace = limb(pose, options);
      workspace.placer.place(rig.request(ARM, pose, options, TARGET), 15, 0);
      workspace.placer.free(rig.request(ARM, pose, options, TARGET), -30, 1);
    }
    assert.deepEqual(rig.counts(), { skeleton: 0, axes: 0, demands: 0, maps: 2 * cases.length });

    // The one-shot preparation this replaces resolves them for every pose.
    rig.reset();
    for (const [pose, options] of cases) oneShot(pose, options);
    const old: ICounts = rig.counts();
    assert.ok(old.demands >= 2 * cases.length);
    assert.ok(old.axes > 0);
  });

  test("reads no frame of a pose whose caller hands over its resolved frames", () => {
    const rig: IRig = prepareRig();
    const limb = prepareSeededChainFitLimb(rig.limb(ARM), rig.resolution);
    const pose: IAutoMoviePose = posed(CASES[0]![0]);
    const authored: IAutoMovieResolvedBones = rig.resolution.resolveMap(pose);
    rig.reset();
    const workspace = limb(pose, { authored });
    workspace.chain.authored();
    assert.deepEqual(rig.counts(), { skeleton: 0, axes: 0, demands: 0, maps: 0 });
  });

  test("keeps raw frame demand narrow while admitting all joint records", () => {
    const rig: IRig = prepareRig();
    const request: ReturnType<IRig["limb"]> = rig.limb(ARM);
    const read: ReturnType<typeof prepareChainBoneDemand> =
      prepareChainBoneDemand(request, undefined, [ARM.lower]);
    const source: IAutoMoviePose = posed(CASES[1]![0]);
    const result: IAutoMovieResolvedBones = read(source);
    const expected: IAutoMovieResolvedBones = rig.resolution.resolveMap(source);
    const lower: number = INDEX[ARM.lower]!;
    assert.equal(result[INDEX[ARM.upper]!], undefined);
    assert.equal(result[INDEX[ARM.effector]!], undefined);
    // One picometre covers the two links and their metre-scale placement.
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(nclose(result[lower]!.worldPosition[axis],
        expected[lower]!.worldPosition[axis], 1e-12));
    const extra: IAutoMovieJointPose = {
      bone: ARM.effector,
      get flexion(): number { throw new Error("unread effector joint"); },
      twist: null,
      abduction: null,
    };
    assert.throws(() => read({ ...source, joints: [...source.joints, extra] }),
      /unread effector joint/);
  });

  test("admits an immutable source without demanding its effector frame", () => {
    const rig: IRig = prepareRig();
    const limb: ReturnType<typeof prepareSeededChainFitLimb> =
      prepareSeededChainFitLimb(rig.limb(ARM), rig.resolution);
    const source: IAutoMoviePose = posed(CASES[2]![0]);
    const chain: ReturnType<typeof limb>["chain"] = limb(source, CASES[2]![1]).chain;
    const expected: IAutoMovieVector3 =
      rig.resolution.resolveMap(source)[INDEX[ARM.effector]!]!.worldPosition;
    rig.reset();
    assert.equal(chain.admitSource(), undefined);
    assert.equal(rig.counts().maps, 0);

    // A custom reader still admits the source and hands its point directly
    // to the fallback. Keep its own record order and read it exactly once.
    let calls: number = 0;
    const bound: ReturnType<typeof prepareChainFitWorkspace> = prepareChainFitWorkspace(
      rig.request(ARM, source, {}),
      (): IAutoMovieResolvedBones => {
        ++calls;
        return rig.resolution.resolveMap(source);
      },
      rig.resolution,
    );
    assert.equal(calls, 0);
    const point: IAutoMovieVector3 | undefined = bound.chain.admitSource();
    assert.ok(point);
    // One picometre covers the metre-scale shoulder and two arm links.
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(nclose(point[axis], expected[axis], 1e-12));
    assert.equal(calls, 1);
  });

  test("equals the one-shot workspace of each request to the bit", () => {
    const rig: IRig = prepareRig();
    const limb = prepareSeededChainFitLimb(rig.limb(ARM), rig.resolution);
    for (const [joints, options] of CASES) {
      const pose: IAutoMoviePose = posed(joints);
      const actual = limb(pose, options);
      const expected = prepareChainFitWorkspace(
        rig.request(ARM, pose, options),
        undefined,
        rig.resolution,
        () => rig.plant(ARM, pose),
      );
      // Each placed chain carries its own constants' readers.
      const { rig: _actual, ...placed } = actual.chain.prepared!;
      const { rig: _expected, ...plant } = expected.chain.prepared!;
      assert.deepStrictEqual(placed, plant);
      assert.deepStrictEqual(actual.chain.rig.held(), expected.chain.rig.held());
      assert.deepStrictEqual(
        actual.chain.rig.heldRotation(),
        expected.chain.rig.heldRotation(),
      );
      for (const target of [TARGET, NEAR_TARGET, FAR_TARGET]) {
        const request = rig.request(ARM, pose, options, target);
        for (const [swivel, branch] of SWIVELS) {
          assert.deepStrictEqual(
            actual.placer.place(request, swivel, branch),
            expected.placer.place(request, swivel, branch),
          );
          assert.deepStrictEqual(
            actual.placer.free(request, swivel, branch),
            expected.placer.free(request, swivel, branch),
          );
        }
        const fitted = prepareSolveChainFit(actual)(target);
        const reference = prepareSolveChainFit(expected)(target);
        assert.deepStrictEqual(fitted.pose, reference.pose);
        assert.deepStrictEqual(fitted.seed, reference.seed);
        assert.deepStrictEqual(
          actual.effector(fitted.pose),
          expected.effector(fitted.pose),
        );
        assert.deepStrictEqual(
          actual.rotation(fitted.pose),
          expected.rotation(fitted.pose),
        );
      }
    }
  });

  test("places a chain without rig constants by each pose's forward kinematics", () => {
    // The shoulder is the upper arm's parent, so the elbow is not its child.
    const skipped: IAutoMoviePlantChain = {
      upper: "rightShoulder",
      lower: "rightLowerArm",
      effector: "rightHand",
    };
    const rig: IRig = prepareRig();
    const limb = prepareSeededChainFitLimb(rig.limb(skipped), rig.resolution);
    for (const [joints, options] of CASES) {
      const pose: IAutoMoviePose = posed(joints);
      const actual = limb(pose, options);
      const expected = prepareChainFitWorkspace(
        rig.request(skipped, pose, options),
        undefined,
        rig.resolution,
      );
      assert.deepStrictEqual(actual.chain.prepared, expected.chain.prepared);
      const fitted = prepareSolveChainFit(actual)(TARGET);
      const reference = prepareSolveChainFit(expected)(TARGET);
      assert.deepStrictEqual(fitted.pose, reference.pose);
      assert.deepStrictEqual(fitted.seed, reference.seed);
    }
  });
});

const TARGET: IAutoMovieVector3 = { x: 0.32, y: 1.22, z: 0.21 };
const NEAR_TARGET: IAutoMovieVector3 = { x: 0.2, y: 1.38, z: 0.05 };
const FAR_TARGET: IAutoMovieVector3 = { x: 1.4, y: 1.4, z: 0 };
const SWIVELS: readonly [number, number][] = [
  [0, 0],
  [15, 1],
  [-120, 0],
  [180, 2],
];
const TURN: IAutoMovieQuaternion = normalize({ x: 0.2, y: -0.1, z: 0.3, w: 0.9 });
const CASES: readonly [readonly IAutoMovieJointPose[], ILimbOptions][] = [
  [[joint("rightShoulder", 10, -5, null)], {}],
  [
    [
      joint("rightShoulder", -12, 8, null),
      joint("rightUpperArm", 30, 20, 10),
      joint("rightLowerArm", 40, null, 5),
    ],
    { effectorRotation: TURN },
  ],
  [
    [joint("rightShoulder", 4, 0, null), joint("rightHand", 10, 5, null)],
    {
      reference: {
        upper: joint("rightUpperArm", 20, 30, 0),
        lower: joint("rightLowerArm", 60, null, 0),
        weight: 0.5,
      },
      obstruction: (mid: IAutoMovieVector3): number => Math.max(0, 1.3 - mid.y),
      bend: { x: 0, y: -1, z: 0 },
    },
  ],
  [
    [joint("rightShoulder", -20, 10, null)],
    {
      effectorRotation: TURN,
      near: { swivel: 25, branch: 0, tolerance: 1, prescribed: true },
    },
  ],
];

/** A shoulder, arm and hand on counting readers of the rig and its tables. */
interface IRig {
  resolution: IAutoMovieSkeletonPoseResolution.IRig;
  limb(chain: IAutoMoviePlantChain): Parameters<typeof prepareSeededChainFitLimb>[0];
  request(
    chain: IAutoMoviePlantChain,
    pose: IAutoMoviePose,
    options: ILimbOptions,
    target?: IAutoMovieVector3,
  ): Parameters<typeof prepareChainFitWorkspace>[0] & { target: IAutoMovieVector3 };
  plant(chain: IAutoMoviePlantChain, pose: IAutoMoviePose): IAutoMoviePreparedChainPlant | null;
  reset(): void;
  counts(): ICounts;
}

function prepareRig(): IRig {
  const counts: ICounts = { skeleton: 0, axes: 0, demands: 0, maps: 0 };
  const bones: readonly IAutoMovieBone[] = [
    bone("rightShoulder", null, rest({ x: 0, y: 1.4, z: 0 }, IDENTITY), {
      flexion: { min: -30, max: 30 },
      abduction: { min: -20, max: 20 },
      twist: null,
    }),
    bone(
      "rightUpperArm",
      "rightShoulder",
      rest({ x: 0.15, y: 0, z: 0 }, normalize({ x: 0, y: 0, z: 0.087, w: 0.996 })),
      {
        flexion: { min: -60, max: 180 },
        abduction: { min: -45, max: 180 },
        twist: { min: -90, max: 90 },
      },
    ),
    bone("rightLowerArm", "rightUpperArm", rest({ x: 0.3, y: 0, z: 0 }, IDENTITY), {
      flexion: { min: 0, max: 145 },
      abduction: null,
      twist: { min: -90, max: 90 },
    }),
    bone("rightHand", "rightLowerArm", rest({ x: 0.25, y: 0, z: 0 }, IDENTITY), {
      flexion: { min: -70, max: 80 },
      abduction: { min: -20, max: 30 },
      twist: null,
    }),
  ];
  const skeleton: IAutoMovieSkeleton = {
    id: "limb",
    get bones(): IAutoMovieBone[] {
      ++counts.skeleton;
      return bones as IAutoMovieBone[];
    },
  };
  const jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    Object.fromEntries(bones.map((own: IAutoMovieBone) => [own.bone, AXES]));
  // One chain from the shoulder: each bone the only child of the one before.
  const children: (readonly IAutoMovieBone[] | undefined)[] = [];
  for (const own of bones)
    if (own.parent !== null)
      children[INDEX[own.parent]!] = [own];
  const topology: IAutoMovieSkeletonTopology = {
    roots: [bones[0]!],
    children,
    reachableBones: bones.map((own: IAutoMovieBone) => own.bone),
  };
  const resolution: IAutoMovieSkeletonPoseResolution.IRig =
    prepareSkeletonPoseResolution(skeleton, jointAxes, undefined, topology);
  // Count every read of a clinical vector of the rig's merged axes, which a
  // basis resolution reads.
  Object.defineProperty(resolution, "jointAxes", {
    value: Object.fromEntries(
      Object.entries(resolution.jointAxes).map(([name, axes]) => [
        name,
        countedAxes(counts, axes!),
      ]),
    ),
  });
  // Count the demands a caller prepares and the poses it maps through them.
  const prepareBones = resolution.prepareBones.bind(resolution);
  resolution.prepareBones = (requested) => {
    ++counts.demands;
    const demand = prepareBones(requested);
    return {
      ...demand,
      map: (pose: IAutoMoviePose): IAutoMovieResolvedBones => {
        ++counts.maps;
        return demand.map(pose);
      },
    };
  };
  const limb = (chain: IAutoMoviePlantChain) => ({
    skeleton,
    chain,
    topology,
    jointAxes,
  });
  return {
    resolution,
    limb,
    request: (chain, pose, options, target = TARGET) => {
      const { reference, authored: _, ...goal } = options;
      return {
        ...limb(chain),
        pose,
        target,
        ...goal,
        ...(reference === undefined
          ? {}
          : {
              ...(reference.weight === undefined
                ? {}
                : { referenceWeight: reference.weight }),
              referencePose: { ...pose, joints: [reference.upper, reference.lower] },
            }),
      };
    },
    plant: (chain, pose) => {
      const constants = plantingPrepareChainConstants({
        skeleton,
        chain,
        jointAxes: resolution.jointAxes,
      });
      if (constants === null) return null;
      // The parent frame through a demand, as a caller of the fit reads it.
      const parent = prepareBones([constants.parent!]).map(pose)[
        INDEX[constants.parent!]!
      ];
      return parent === undefined
        ? null
        : plantingPreparePlaceChainPlant(constants)(parent);
    },
    reset: (): void => {
      counts.skeleton = 0;
      counts.axes = 0;
      counts.demands = 0;
      counts.maps = 0;
    },
    counts: (): ICounts => ({ ...counts }),
  };
}

// The rig's fixed index of each fixture bone, which frame arrays are read by.
const INDEX: Readonly<Partial<Record<AutoMovieHumanoidBone, number>>> = {
  rightShoulder: 13,
  rightUpperArm: 14,
  rightLowerArm: 15,
  rightHand: 16,
};
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const AXES: IAutoMovieJointAxes = {
  flexion: { x: 0, y: 0, z: 1 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 1, y: 0, z: 0 },
};

/** The same axes, counting each read of a clinical vector. */
function countedAxes(
  counts: ICounts,
  axes: IAutoMovieJointAxes,
): IAutoMovieJointAxes {
  return {
    ...axes,
    get flexion(): IAutoMovieVector3 {
      ++counts.axes;
      return axes.flexion;
    },
    get abduction(): IAutoMovieVector3 {
      ++counts.axes;
      return axes.abduction;
    },
    get twist(): IAutoMovieVector3 {
      ++counts.axes;
      return axes.twist;
    },
  };
}

function bone(
  name: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  transform: IAutoMovieTransform,
  constraint: IAutoMovieBone["constraint"],
): IAutoMovieBone {
  return { bone: name, parent, rest: transform, constraint };
}

function rest(
  translation: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieTransform {
  return { translation, rotation, scale: { x: 1, y: 1, z: 1 } };
}

function joint(
  name: AutoMovieHumanoidBone,
  flexion: number | null,
  abduction: number | null,
  twist: number | null,
): IAutoMovieJointPose {
  return { bone: name, flexion, abduction, twist };
}

function posed(joints: readonly IAutoMovieJointPose[]): IAutoMoviePose {
  return {
    skeleton: "limb",
    root: {
      translation: { x: 0.1, y: 0, z: -0.2 },
      rotation: normalize({ x: 0, y: 0.13, z: 0, w: 0.99 }),
      scale: { x: 1, y: 1, z: 1 },
    },
    joints: [...joints],
  };
}

function normalize(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  const n: number = Math.hypot(q.x, q.y, q.z, q.w);
  return { x: q.x / n, y: q.y / n, z: q.z / n, w: q.w / n };
}
