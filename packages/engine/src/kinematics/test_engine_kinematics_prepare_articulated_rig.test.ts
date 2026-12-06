import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieJointSpherical,
  IAutoMovieTransform,
} from "@automovie/interface";
import { assert } from "../../../../tooling/test-runner/src/support/unit";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Named rigid FK admits its graph and computes current parent-space rotations.
 *
 * Scenarios:
 *
 * 1. An unsorted three-link tree has neutral points (0,0),(1,0),(2,0). A base Z
 *    quarter turn gives (0,0),(0,1),(0,2); a link Z quarter turn gives
 *    (0,0),(1,0),(1,1), independently of node declaration order.
 * 2. A translated root moves every frame. The demand for the middle link
 *    includes its parent and omits its child. Prepared data survive changes
 *    to the input rig and to previous results.
 * 3. Explicit degree boxes include endpoints and reject an overshoot or an
 *    immobile-axis turn. Malformed trees, scales, rotations, axes and intervals
 *    refuse without a substitute pose.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers unordered named forward kinematics, prepared ownership, live joint values and axis, graph or range admission.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a code-authored three-link rig and resolves it under explicit root and joint changes. The same owner receives malformed definitions and out-of-range queries.
 * @evidence contracts/development/testing.md#independent-expectations The neutral links lie along +X. A base quarter turn maps both offsets to +Y, while a link turn changes only its descendant. Exact range endpoints and graph structure distinguish valid poses from admission refusals.
 */
export function test_engine_kinematics_prepare_articulated_rig(): void {
  const findings: string[] = [];
  const source: IAutoMovieArticulatedRig<Bone> = rig();
  const prepared: IAutoMovieArticulatedRigReader<Bone> =
    AutoMovieEngineKinematics.prepareArticulatedRig(source);
  assert.deepEqual(
    prepared.bones,
    [
    "base",
    "link",
    "tip",
],
    "parent-first slots",
  );
  const full: IAutoMovieArticulatedRigReader.IDemand = prepared.demand();
  const middle: IAutoMovieArticulatedRigReader.IDemand = prepared.demand([
    "link",
  ]);
  const baseTurn: Rotation = { flexion: 0, abduction: 90, twist: 0 };
  const linkTurn: Rotation = { flexion: null, abduction: 90, twist: null };
  points("neutral", full.read(), [
    [0, 0],
    [1, 0],
    [2, 0],
  ]);
  points("ancestor", full.read([baseTurn]), [
    [0, 0],
    [0, 1],
    [0, 2],
  ]);
  points("child", full.read([undefined, linkTurn]), [
    [0, 0],
    [1, 0],
    [1, 1],
  ]);
  points("middle demand", middle.read([baseTurn]), [[0, 0], [0, 1], undefined]);
  points(
    "root",
    full.read([undefined, linkTurn], {
      translation: { x: 3, y: 4, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    }),
    [
      [3, 4],
      [4, 4],
      [4, 5],
    ],
  );
  const root: IAutoMovieTransform = {
    translation: { x: -3.5, y: 4.125, z: -1.25 },
    rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const carried = full.read([baseTurn], root)[0]!;
  const parent = { position: carried.translation, rotation: carried.rotation };
  const path = prepared.prepareSphericalPath?.("base", ["link", "tip"]);
  assert(path);
  const turns = [linkTurn, { flexion: -13, abduction: 7, twist: -9 }];
  const tip = full.read([baseTurn, ...turns], root)[2]!;
  assert.deepEqual(path(parent, turns), { position: tip.translation, rotation: tip.rotation });
  assert.equal(prepared.prepareSphericalPath?.("base", ["tip"]), undefined);
  assert.equal(prepared.prepareSphericalPath?.("base", []), undefined);
  const mixed = rig();
  mixed.bones.find(({ bone }) => bone === "tip")!.joint = { type: "fixed" };
  assert.equal(AutoMovieEngineKinematics.prepareArticulatedRig(mixed)
    .prepareSphericalPath?.("base", ["link", "tip"]), undefined);
  source.bones[2]!.rest.translation.x = 1000;
  spherical(source.bones[2]!).axes.flexion.x = 0;
  const output: readonly (IAutoMovieTransform | undefined)[] = full.read();
  points("input ownership", output, [
    [0, 0],
    [1, 0],
    [2, 0],
  ]);
  output[2]!.translation.x = 999;
  points("output ownership", full.read(), [
    [0, 0],
    [1, 0],
    [2, 0],
  ]);
  refuses("box limit overshoot", (): unknown =>
    full.read([undefined, { flexion: 0, abduction: 90.001, twist: 0 }]),
  );
  refuses("immobile axis", (): unknown =>
    full.read([undefined, { flexion: 0, abduction: 0, twist: 1 }]),
  );
  refuses("carried path immobile axis", (): unknown =>
    path(parent, [{ flexion: 0, abduction: 0, twist: 1 }]),
  );

  for (const damage of [
    (value: IAutoMovieArticulatedRig<Bone>): void => {
      value.bones[0]!.bone = "base";
    },

    (value: IAutoMovieArticulatedRig<Bone>): void => {
      value.bones[2]!.parent = "tip";
    },
    (value: IAutoMovieArticulatedRig<Bone>): void => {
      value.bones[2]!.parent = null;
    },
    (value: IAutoMovieArticulatedRig<Bone>): void => {
      value.bones[0]!.rest.scale.x = 2;
    },
    (value: IAutoMovieArticulatedRig<Bone>): void => {
      value.bones[0]!.rest.rotation.w = 0;
    },

    (value: IAutoMovieArticulatedRig<Bone>): void => {
      clinical(value.bones[2]!).abduction!.min = 100;
    },
  ]) {
    const invalid: IAutoMovieArticulatedRig<Bone> = rig();
    damage(invalid);
    refuses("malformed rig", (): unknown =>
      AutoMovieEngineKinematics.prepareArticulatedRig(invalid),
    );
  }
  const skewed: IAutoMovieArticulatedRig<Bone> = rig();
  spherical(skewed.bones[0]!).axes.abduction.x = 1;
  refuses(
    "nonorthogonal basis",
    (): unknown => AutoMovieEngineKinematics.prepareArticulatedRig(skewed),
    "planar-links/tip.axes.abduction flexion and abduction axes must be orthogonal",
  );
  const names = { base: "__proto__", link: "constructor", tip: "toString" };
  const renamed: IAutoMovieArticulatedRig = {
    id: "named-links",
    bones: rig().bones.map(({ bone, parent, rest, joint }) => ({
      bone: names[bone],
      parent: parent === null ? null : names[parent],
      rest,
      joint,
    })),
  };
  const indexed = AutoMovieEngineKinematics.prepareArticulatedRig(renamed);
  const reordered = AutoMovieEngineKinematics.prepareArticulatedRig({
    ...renamed,
    bones: renamed.bones.slice().reverse(),
  });
  assert.deepEqual(indexed.bones, ["__proto__", "constructor", "toString"]);
  assert.deepEqual(reordered.bones, indexed.bones);
  assert.deepEqual(
    indexed.demand(["toString"]).read([baseTurn]),
    reordered.demand(["toString"]).read([baseTurn]),
  );
  assert.deepEqual(findings, [], "named articulated FK and admission");

  /**
   * Independent literal planar positions test the complete transformed
   * hierarchy.
   */
  function points(
    label: string,
    frames: readonly (IAutoMovieTransform | undefined)[],
    expected: readonly (readonly [number, number] | undefined)[],
  ): void {
    for (const [index, bone] of prepared.bones.entries()) {
      const frame: IAutoMovieTransform | undefined = frames[index];
      const point: readonly [number, number] | undefined = expected[index];
      if (point === undefined) {
        if (frame !== undefined) findings.push(`${label}/${bone} was composed`);
        continue;
      }
      if (
        frame === undefined ||
        !nclose(frame.translation.x, point[0], 1e-12) ||
        !nclose(frame.translation.y, point[1], 1e-12) ||
        !nclose(frame.translation.z, 0, 1e-12)
      )
        findings.push(`${label}/${bone} has a wrong world point`);
    }
  }

  /**
   * Each independent invalid case must throw rather than returning a fabricated
   * frame.
   */
  function refuses(
    label: string,
    run: () => unknown,
    diagnostic?: string,
  ): void {
    try {
      run();
      findings.push(`${label} was accepted`);
    } catch (error) {
      if (
        !(error instanceof RangeError) ||
        (diagnostic !== undefined && !error.message.includes(diagnostic))
      )
        findings.push(`${label}: ${String(error)}`);
    }
  }
}
/** Closed non-humanoid controls for the independent planar fixture. */
type Bone = "base" | "link" | "tip";

/** Local degree input without any humanoid identity. */
type Rotation = Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">;

/**
 * An unsorted tree and its declared degree box, independent of the engine's
 * prepared graph.
 */
function rig(): IAutoMovieArticulatedRig<Bone> {
  return {
    id: "planar-links",
    bones: (["tip", "base", "link"] as const).map(
      (bone: Bone): IAutoMovieArticulatedRig<Bone>["bones"][number] => ({
        bone,
        parent: bone === "base" ? null : bone === "link" ? "base" : "link",
        rest: {
          translation: { x: bone === "base" ? 0 : 1, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        joint: {
          type: "spherical",
          axes: {
            flexion: { x: 1, y: 0, z: 0 },
            abduction: { x: 0, y: 0, z: 1 },
            twist: { x: 0, y: 1, z: 0 },
          },
          limit:
            bone === "link"
              ? {
                  type: "clinical",
                  constraint: {
                    flexion: { min: -45, max: 45 },
                    abduction: { min: 0, max: 90 },
                    twist: null,
                  },
                }
              : { type: "free" },
        },
      }),
    ),
  };
}

/** The spherical joint of a fixture link, to damage its axes. */
function spherical(
  bone: IAutoMovieArticulatedRig.IBone<Bone>,
): IAutoMovieJointSpherical {
  if (bone.joint.type !== "spherical") throw new Error("fixture link");
  return bone.joint;
}

/** The clinical boxes of a fixture link, to damage an interval. */
function clinical(
  bone: IAutoMovieArticulatedRig.IBone<Bone>,
): IAutoMovieJointConstraint {
  const joint: IAutoMovieJointSpherical = spherical(bone);
  if (joint.limit.type !== "clinical") throw new Error("fixture limit");
  return joint.limit.constraint;
}
