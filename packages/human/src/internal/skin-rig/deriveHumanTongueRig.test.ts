import { AutoMovieGeometryRigOperations, AutoMovieGeometrySkinning } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nclose } from "@automovie/config";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieHumanTonguePose,
  IAutoMovieHumanTongueRest,
  IAutoMovieHumanToothPlacement,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTongueSections } from "../head/mouth-construction/humanTongueSections";
import { readHumanTongueSection } from "../head/mouth-construction/readHumanTongueSection";
import { humanTonguePosePrepare } from "../head/tongue-pose/humanTonguePosePrepare";
import { humanSkeletonMathFromAxisAngle } from "../kinematics/skeleton-math/humanSkeletonMathFromAxisAngle";
import { humanSkeletonMathMultiply } from "../kinematics/skeleton-math/humanSkeletonMathMultiply";
import { humanSkeletonMathRotate } from "../kinematics/skeleton-math/humanSkeletonMathRotate";
import type { IHumanTongueRig } from "./IHumanTongueRig";
import { HUMAN_TONGUE_LAW } from "./HUMAN_TONGUE_LAW";
import { deriveHumanTongueRig } from "./deriveHumanTongueRig";
import { readHumanMouthWall } from "./readHumanMouthWall";
import { swapSkinJointSide } from "./swapSkinJointSide";
import { truncateAndNormalizeWeights } from "./truncateAndNormalizeWeights";

/** A tongue 50 mm long and 22 mm high inside a lower arch, scaled by `k`. */
function rest(k: number = 1): IAutoMovieHumanTongueRest {
  return {
    tip: 60 * k,
    back: 10 * k,
    tipTop: 8 * k,
    dorsum: 22 * k,
    floor: 0,
    margin: [
      [15 * k, 18 * k],
      [30 * k, 17 * k],
      [45 * k, 13 * k],
      [58 * k, 6 * k],
    ],
    molars: 30 * k,
  };
}

/** A mouth round that tongue: both arches, both lips and a level palate. */
function mouthOf(): NonNullable<Parameters<typeof deriveHumanTongueRig>[4]> {
  const arch: readonly (readonly [x: number, z: number, turn: number, kind: string])[] = [
    [64, 3, 0.25, "incisor"], [61, 9, 0.6, "incisor"], [53, 14, 1, "canine"],
    [45, 17.5, 1.2, "premolar"], [36, 20, 1.3, "molar"], [25, 22, 1.4, "molar"],
  ];
  const teeth = (["lower", "upper"] as const).flatMap((jaw) => [1, -1].flatMap((side) =>
    arch.map(([x, z, turn, kind]) => ({
      name: `${jaw}.${side}.${x}`, jaw,
      crown: { name: kind, kind, width: 7, depth: 6, height: 8, neck: 5 },
      neck: [x + (jaw === "upper" ? 2 : 0), jaw === "lower" ? 4 : 19, side * z],
      axis: [0, jaw === "lower" ? 1 : -1, 0],
      along: [-Math.sin(turn), 0, side * Math.cos(turn)],
      out: [Math.cos(turn), 0, side * Math.sin(turn)],
    } as unknown as IAutoMovieHumanToothPlacement))));
  return {
    teeth, stomion: 12, slit: 0.5, front: 76, width: 25, upper: 9, lower: 10, ridge: [57, 24],
    cavity: [55, 10].map((x) => ({ x, y: 12, width: 24, up: 14, down: 14, sweep: 0 })),
  };
}

interface IFrame {
  position: AutoMovieVector3Tuple;
  rotation: AutoMovieQuaternionTuple;
}

const JAW: IFrame = {
  position: [-0.03, 0.02, 0],
  rotation: [0, 0, 0, 1],
};

/** Each helper's world frame under a jaw frame, posed by `helpers`. */
function place(
  rig: IHumanTongueRig,
  jaw: IFrame,
  helpers: readonly IAutoMovieHelperPose[] = [],
): Map<AutoMovieSkinJoint, IFrame> {
  const locals = AutoMovieGeometrySkinning.prepareHelperLocals(rig.helpers)({
    helpers: [...helpers],
  });
  const frames: Map<AutoMovieSkinJoint, IFrame> = new Map([["jaw", jaw]]);
  rig.helpers.forEach((helper: IAutoMovieHelperBone, i: number): void => {
    const parent: IFrame = frames.get(helper.parent)!;
    const { translation: t, rotation: r } = locals[i]!;
    const offset: AutoMovieVector3Tuple = humanSkeletonMathRotate(
      parent.rotation,
      [t.x, t.y, t.z],
    );
    frames.set(helper.bone, {
      position: [
        parent.position[0] + offset[0],
        parent.position[1] + offset[1],
        parent.position[2] + offset[2],
      ],
      rotation: humanSkeletonMathMultiply(parent.rotation, [r.x, r.y, r.z, r.w]),
    });
  });
  return frames;
}

/** World place of the tongue's front end, carried by the tip helper, mm. */
function tipAt(
  rig: IHumanTongueRig,
  tongue: IAutoMovieHumanTonguePose,
): AutoMovieVector3Tuple {
  const read = humanTonguePosePrepare({
    skeleton: { id: "tongue", bones: [], helpers: rig.helpers },
    tongueMotions: rig.motions,
  });
  const helper: IFrame = place(rig, JAW).get("tongueTip")!;
  const { tip, tipTop } = rest();
  // The helper rests unturned here, so the offset is already in its frame.
  const offset: AutoMovieVector3Tuple = [
    tip / 1000 - helper.position[0],
    tipTop / 1000 - helper.position[1],
    0,
  ];
  const posed: IFrame = place(rig, JAW, read(tongue)).get("tongueTip")!;
  const arm: AutoMovieVector3Tuple = humanSkeletonMathRotate(posed.rotation, offset);
  return [
    (posed.position[0] + arm[0]) * 1000,
    (posed.position[1] + arm[1]) * 1000,
    (posed.position[2] + arm[2]) * 1000,
  ];
}

describe("deriveHumanTongueRig", (): void => {
  const rig: IHumanTongueRig = deriveHumanTongueRig(rest(), 0, JAW);

  test("dorsal thickness alone does not change the chain's reach", (): void => {
    const thicker: IHumanTongueRig = deriveHumanTongueRig({ ...rest(), dorsum: 24 }, 0, JAW);
    const neutral: AutoMovieVector3Tuple = tipAt(rig, {});
    const other: AutoMovieVector3Tuple = tipAt(thicker, {});
    for (const protrusion of [-1, 1]) {
      const a: AutoMovieVector3Tuple = tipAt(rig, { protrusion });
      const b: AutoMovieVector3Tuple = tipAt(thicker, { protrusion });
      for (let k: number = 0; k < 3; ++k) {
        const error: number = (a[k]! - neutral[k]!) - (b[k]! - other[k]!);
        assert.ok(Math.abs(error) < 1e-9, `tip excursion changed by ${error} mm on axis ${k}`);
      }
    }
  });

  test("the two sides of a closing section share one limiting motion", (): void => {
    const tongue: IAutoMovieHumanTongueRest = rest();
    const sections: ReturnType<typeof humanTongueSections> = humanTongueSections(tongue);
    for (const end of [0, 1]) {
      function difference(distance: number): number {
        const x: number = end ? tongue.tip - distance : tongue.back + distance;
        const section: ReturnType<typeof readHumanTongueSection> = readHumanTongueSection(
          sections, (x - tongue.back) / (tongue.tip - tongue.back),
        );
        const scores: Map<AutoMovieSkinJoint, number> = new Map();
        for (const sign of [-1, 1]) {
          const y: number = section.centre + (sign === 1 ? section.up : -section.down);
          const binding: ReturnType<typeof truncateAndNormalizeWeights> = truncateAndNormalizeWeights(
            rig.weigh([x / 1000, y / 1000, 0]), "tongueBase", swapSkinJointSide,
          );
          binding.joints.forEach((joint: AutoMovieSkinJoint, i: number): void => {
            scores.set(joint, (scores.get(joint) ?? 0) + sign * binding.weights[i]!);
          });
        }
        return Math.max(...Array.from(scores.values(), Math.abs));
      }
      const far: number = difference(0.001);
      const near: number = difference(0.0001);
      assert.ok(near <= far / 5 + 1e-12, `end ${end} helper difference ${near} vs ${far}`);
    }
  });

  test("a section follows one turn, shared between the chain and the margins of its side", (): void => {
    const chain: readonly AutoMovieSkinJoint[] = ["tongueBase", "tongueRoot", "tongueBody", "tongueBlade", "tongueTip"];
    const parent: ReadonlyMap<AutoMovieSkinJoint, AutoMovieSkinJoint> =
      new Map(rig.helpers.map(({ bone, parent }) => [bone, parent]));
    const sections: ReturnType<typeof humanTongueSections> = humanTongueSections(rest());
    for (let i = 0; i <= 200; ++i) {
      const share: number = i / 200;
      const x: number = (rest().back + share * (rest().tip - rest().back)) / 1000;
      const { centre, half } = readHumanTongueSection(sections, share);
      // The chain's share with the margins counted to the joint they ride on.
      const shares = [-1, -0.6, 0, 0.3, 1].map((across): number[] => {
        const weights = rig.weigh([x, centre / 1000, across * half / 1000]);
        assert.ok(weights.size <= 4, `${weights.size} joints at ${share}`);
        const sum: Map<AutoMovieSkinJoint, number> = new Map(chain.map((joint) => [joint, 0]));
        for (const [joint, weight] of weights) {
          if (joint.startsWith(across < 0 ? "right" : "left")) assert.fail(`${joint} at ${across}`);
          const own: AutoMovieSkinJoint = chain.includes(joint) ? joint : parent.get(joint)!;
          sum.set(own, sum.get(own)! + weight);
        }
        return [...sum.values()];
      });
      for (const row of shares) {
        assert.ok(nclose(row.reduce((a, b) => a + b, 0), 1, 1e-12));
        row.forEach((weight, k) => assert.ok(nclose(weight, shares[0]![k]!, 1e-12)));
      }
    }
    // The root end stays on the floor of the mouth, and the front end is the tip's.
    assert.deepEqual([...rig.weigh([rest().back / 1000, 0.01, 0])], [["tongueBase", 1]]);
    assert.deepEqual([...rig.weigh([rest().tip / 1000, 0.008, 0])], [["tongueTip", 1]]);
  });

  test("turning aside lifts neither side of the chain", (): void => {
    for (const { field, helper, values } of HUMAN_TONGUE_LAW.motions)
      if (field === "lateral" && !helper.startsWith("left")) assert.equal(Math.abs(values[0]), 0);
  });

  test("a symmetric slide has no crease at the dorsal midline", (): void => {
    const dorsal = (z: number): number => {
      const binding = truncateAndNormalizeWeights(
        rig.weigh([0.04, 0.021, z]), "tongueBase", swapSkinJointSide,
      );
      return binding.weights[binding.joints.indexOf("tongueBody")]!;
    };
    const centre: number = dorsal(0);
    const near: number = Math.abs(dorsal(0.00005) - centre);
    const far: number = Math.abs(dorsal(0.0001) - centre);
    assert.ok(near <= far / 3 + 1e-12, `dorsal change ${near} vs ${far}`);
  });

  test("the fourth influence leaves the dorsum continuously", (): void => {
    for (const x of [32, 40]) {
      let previous: Map<AutoMovieSkinJoint, number> = new Map();
      let jump: number = 0;
      for (let i: number = 0; i <= 3000; ++i) {
        const binding = truncateAndNormalizeWeights(
          rig.weigh([x / 1000, 0.021, i / 1e6]), "tongueBase", swapSkinJointSide,
        );
        const next: Map<AutoMovieSkinJoint, number> = new Map();
        binding.joints.forEach((joint: AutoMovieSkinJoint, k: number): void => {
          next.set(joint, (next.get(joint) ?? 0) + binding.weights[k]!);
        });
        if (i > 0)
          for (const [joint, weight] of previous)
            jump = Math.max(jump, Math.abs(weight - (next.get(joint) ?? 0)));
        previous = next;
      }
      assert.ok(jump * 50 < 0.1, `step at ${x} mm could jump ${jump * 50} mm`);
    }
  });

  test("hangs eight bilateral helpers on a base on the jaw, each after its parent, inside the tongue", (): void => {
    assert.equal(rig.helpers.length, 9);
    assert.deepEqual([rig.helpers[0]!.bone, rig.helpers[0]!.parent], ["tongueBase", "jaw"]);
    const seen: Set<AutoMovieSkinJoint> = new Set(["jaw"]);
    for (const helper of rig.helpers) {
      assert.ok(seen.has(helper.parent), `${helper.bone} before ${helper.parent}`);
      seen.add(helper.bone);
    }
    const frames = place(rig, JAW);
    for (const [left, right] of [
      ["leftTongueBodyMargin", "rightTongueBodyMargin"],
      ["leftTongueBladeMargin", "rightTongueBladeMargin"],
    ] as const) {
      const l = frames.get(left)!.position;
      const r = frames.get(right)!.position;
      assert.ok(l[2] < 0, `${left} lies on the person's left`);
      assert.ok(Math.abs(l[0] - r[0]) < 1e-12 && Math.abs(l[1] - r[1]) < 1e-12);
      assert.ok(Math.abs(l[2] + r[2]) < 1e-12);
    }
    const { tip, back, floor, dorsum } = rest();
    for (const [bone, frame] of frames) {
      if (bone === "jaw" || bone === "tongueBase") continue;
      const [x, y] = [frame.position[0] * 1000, frame.position[1] * 1000];
      assert.ok(x > back && x < tip, `${bone} along the tongue at ${x}`);
      assert.ok(y >= floor && y <= dorsum + 1e-9, `${bone} within its height at ${y}`);
    }
    // The chain runs from the root back to the tip forward.
    const chain = ["tongueRoot", "tongueBody", "tongueBlade", "tongueTip"].map(
      (bone: string): number => frames.get(bone as AutoMovieSkinJoint)!.position[0],
    );
    assert.ok(chain.every((x: number, i: number): boolean => i === 0 || x > chain[i - 1]!));
  });

  test("rests where its tongue does whatever the jaw's frame and the head's turn", (): void => {
    const turned: IFrame = {
      position: [0.01, -0.04, 0],
      rotation: humanSkeletonMathFromAxisAngle([0, 0, 1], 12),
    };
    const a = place(rig, JAW);
    const b = place(deriveHumanTongueRig(rest(), 7, turned), turned);
    for (const [bone, frame] of a) {
      if (bone === "jaw" || bone === "tongueBase") continue;
      const other = b.get(bone)!;
      for (let k: number = 0; k < 3; ++k)
        assert.ok(Math.abs(frame.position[k]! - other.position[k]!) < 1e-12, `${bone} place`);
    }
  });

  test("moves the tip the way each tongue field names", (): void => {
    const still = tipAt(rig, {});
    const shift = (tongue: IAutoMovieHumanTonguePose): AutoMovieVector3Tuple => {
      const p = tipAt(rig, tongue);
      return [p[0] - still[0], p[1] - still[1], p[2] - still[2]];
    };
    assert.ok(shift({ protrusion: 1 })[0] > 10, "protrusion 1 slides it forward");
    assert.ok(shift({ protrusion: -1 })[0] < 0, "protrusion -1 draws it back");
    assert.ok(shift({ height: 1 })[1] > 5, "height 1 raises it");
    assert.ok(shift({ tipElevation: 1 })[1] > 3, "tipElevation 1 raises it");
    assert.ok(shift({ tipElevation: -1 })[1] < -3, "tipElevation -1 lowers it");
    assert.ok(shift({ curl: 1 })[1] > 3, "curl 1 raises it");
    assert.ok(shift({ press: 1 })[1] > 3, "press 1 raises it");
    for (const field of ["lateral", "tipLateral"] as const) {
      const left = shift({ [field]: 1 });
      const right = shift({ [field]: -1 });
      assert.ok(left[2] < -3, `${field} 1 turns it to the person's left`);
      assert.ok(Math.abs(left[2] + right[2]) < 1e-9, `${field} mirrors`);
      assert.ok(Math.abs(left[0] - right[0]) < 1e-9 && Math.abs(left[1] - right[1]) < 1e-9);
    }
  });

  test("no sum of the fields carries the tongue through the floor of its mouth", (): void => {
    const turned: IFrame = {
      position: [0.01, -0.04, 0],
      rotation: humanSkeletonMathFromAxisAngle([0, 0, 1], 12),
    };
    // Rounding of metres below one, in millimetres.
    const rounding: number = 1e-10;
    for (const jaw of [JAW, turned])
      for (const tipTop of [0.5, 4, 8, 14]) {
        const tongue: IAutoMovieHumanTongueRest = { ...rest(), tipTop, floor: -1.5 };
        const own: IHumanTongueRig = deriveHumanTongueRig(tongue, 0, jaw);
        const read = humanTonguePosePrepare({
          skeleton: { id: "tongue", bones: [], helpers: own.helpers },
          tongueMotions: own.motions,
        });
        const settle = AutoMovieGeometryRigOperations.prepareResolveHelperFollow({
          bones: [], helpers: own.helpers, floors: [own.floor],
        });
        const still = place(own, jaw);
        const lowest = (helpers: readonly IAutoMovieHelperPose[]): number => {
          const frames = place(own, jaw, helpers);
          return 1000 * Math.min(...own.floor.points.map(({ position: p, joints, weights }): number => {
            const arm: AutoMovieVector3Tuple = humanSkeletonMathRotate(jaw.rotation, [p.x, p.y, p.z]);
            const point: AutoMovieVector3Tuple = [
              jaw.position[0] + arm[0], jaw.position[1] + arm[1], jaw.position[2] + arm[2],
            ];
            return joints.reduce((height: number, joint: AutoMovieSkinJoint, k: number): number => {
              const from: IFrame = still.get(joint)!;
              const to: IFrame = frames.get(joint)!;
              const [x, y, z, w]: AutoMovieQuaternionTuple = from.rotation;
              const moved: AutoMovieVector3Tuple = humanSkeletonMathRotate(
                humanSkeletonMathMultiply(to.rotation, [-x, -y, -z, w]),
                [point[0] - from.position[0], point[1] - from.position[1], point[2] - from.position[2]],
              );
              return height + weights[k]! * (to.position[1] + moved[1]);
            }, 0);
          })) - tongue.floor;
        };
        const bottom: number = Math.min(0, lowest([]));
        assert.ok(bottom >= -rounding, `rests ${bottom} mm under its floor`);

        const lowered: IAutoMovieHumanTonguePose = { height: -1, tipElevation: -1, curl: -1 };
        for (const pose of [
          { height: -1 }, { tipElevation: -1 }, { curl: -1 }, lowered,
          { ...lowered, protrusion: 1 }, { ...lowered, protrusion: -1 },
          { ...lowered, roll: 1, lateral: 1 }, { ...lowered, roll: -1, width: 1, tipLateral: 1 },
        ] satisfies IAutoMovieHumanTonguePose[]) {
          const { helpers } = settle({ skeleton: "tongue", root: null, joints: [], helpers: read(pose) });
          const least: number = lowest(helpers!);
          assert.ok(least >= -rounding, `${JSON.stringify(pose)} at tip ${tipTop}: ${least} mm`);
        }
        // The plain sum passes the floor, so the floor is what stops it.
        assert.ok(lowest(read(lowered)) < -1);
      }
  });

  test("a tongue put out clears the teeth and the lips of an open mouth and halts in a shut one", (): void => {
    const mouth = mouthOf();
    const own: IHumanTongueRig = deriveHumanTongueRig(rest(), 0, JAW, undefined, mouth);
    const [lower, upper] = [readHumanMouthWall(mouth, "lower"), readHumanMouthWall(mouth, "upper")];
    const read = humanTonguePosePrepare({
      skeleton: { id: "tongue", bones: [], helpers: own.helpers }, tongueMotions: own.motions,
    });
    const settle = AutoMovieGeometryRigOperations.prepareResolveHelperFollow({
      bones: [], helpers: own.helpers, floors: [own.floor],
    }, { jaw: own.helpers[1]!.axes! });
    /** The floor's points in the head's frame of a jaw open by some degrees, millimetres. */
    const points = (helpers: readonly IAutoMovieHelperPose[]): AutoMovieVector3Tuple[] => {
      const [still, frames] = [place(own, JAW), place(own, JAW, helpers)];
      return own.floor.points.map(({ position: p, joints, weights }): AutoMovieVector3Tuple => {
        const sum: AutoMovieVector3Tuple = [0, 0, 0];
        joints.forEach((joint, k): void => {
          const [from, to] = [still.get(joint)!, frames.get(joint)!];
          const [x, y, z, w]: AutoMovieQuaternionTuple = from.rotation;
          const arm: AutoMovieVector3Tuple = humanSkeletonMathRotate(
            humanSkeletonMathMultiply(to.rotation, [-x, -y, -z, w]),
            [p.x + JAW.position[0] - from.position[0], p.y + JAW.position[1] - from.position[1], p.z - from.position[2]],
          );
          for (const a of [0, 1, 2] as const) sum[a] += 1000 * weights[k]! * (to.position[a] + arm[a]);
        });
        return sum;
      });
    };
    const pose = (
      opening: number, tongue: IAutoMovieHumanTonguePose, slide?: IAutoMovieVector3,
    ): AutoMovieVector3Tuple[] => points(settle({
      skeleton: "tongue", root: null,
      helpers: [
        ...(slide === undefined
          ? [] : [{ bone: "tongueBase" as const, flexion: null, abduction: null, twist: null, translation: slide }]),
        ...read(tongue),
      ],
      joints: [{ bone: "jaw", flexion: opening, abduction: null, twist: null }],
    }).helpers!);
    /** Greatest depth of a point in the lower wall, millimetres. */
    const depth = (at: readonly AutoMovieVector3Tuple[]): number =>
      Math.max(...at.map(([x, y, z]) => (lower(x, z) ?? -Infinity) - y));
    const front = (at: readonly AutoMovieVector3Tuple[]): number => Math.max(...at.map(([x]) => x));

    // A tongue at rest beside the crowns touches none, so no depth is granted.
    assert.ok(depth(points([])) <= 0);
    assert.ok(depth(points(read({ protrusion: 1 }))) > 3, "the plain sum passes the teeth");
    const out = pose(40, { protrusion: 1 });
    assert.ok(depth(out) < 0.1, `${depth(out)} mm deep in the teeth`);
    assert.ok(front(out) > 85, `put out to ${front(out)} mm`);

    // Shut, the upper crowns stop it behind the lips.
    const shut = pose(0, { protrusion: 1 });
    assert.ok(front(shut) < mouth.front, `put out to ${front(shut)} mm through shut teeth`);
    const [still, raised] = [pose(0, { height: 0.001 }), pose(0, { height: 1 })];
    raised.forEach(([x, y, z], i): void => {
      const bound: number = Math.max(mouth.cavity[0]!.y + mouth.cavity[0]!.up, still[i]![1]);
      assert.ok(y <= bound + 0.05, `${y} mm over the palate at ${x}`);
      const hang: number | null = upper(x, z);
      if (hang !== null && upper(still[i]![0], still[i]![2]) === null)
        assert.ok(y <= hang + 0.1, `${y - hang} mm in the upper crowns`);
    });
    assert.ok(Math.max(...raised.map(([, y]) => y)) > Math.max(...still.map(([, y]) => y)) + 1, "it still rises");

    // A jaw that slid back and up carries the tongue along. The palate halts it there too.
    const slide: IAutoMovieVector3 = { x: -0.002, y: 0.0005, z: 0 };
    const [low, high] = [pose(0, { height: 0.001 }, slide), pose(0, { height: 1 }, slide)];
    const palate: number = mouth.cavity[0]!.y + mouth.cavity[0]!.up;
    high.forEach(([x, y], i): void =>
      assert.ok(y <= Math.max(palate, low[i]![1]) + 0.05, `${y} mm over the palate at ${x} after a slide`));
    assert.ok(Math.max(...high.map(([, y]) => y)) > Math.max(...low.map(([, y]) => y)) + 1, "it still rises after a slide");
  });

  test("no turn of the tongue turns the slide of its base", (): void => {
    const slide: IAutoMovieVector3 = { x: 0.016, y: -0.001, z: 0.005 };
    const base: IAutoMovieHelperPose =
      { bone: "tongueBase", flexion: null, abduction: null, twist: null, translation: slide };
    const read = humanTonguePosePrepare({
      skeleton: { id: "tongue", bones: [], helpers: rig.helpers }, tongueMotions: rig.motions,
    });
    for (const tongue of [{}, { height: 1 }, { protrusion: 1, lateral: 1 }, { curl: 1, roll: -1 }]) {
      const [still, slid] = [place(rig, JAW, read(tongue)), place(rig, JAW, [base, ...read(tongue)])];
      for (const [bone, { position, rotation }] of slid) {
        if (bone === "jaw") continue;
        const from: IFrame = still.get(bone)!;
        [slide.x, slide.y, slide.z].forEach((along, k): void =>
          assert.ok(Math.abs(position[k]! - from.position[k]! - along) <= 1e-12, `${bone} on axis ${k}`));
        assert.deepEqual(rotation, from.rotation);
      }
    }
  });

  test("the floor leaves a tongue without a turn at rest", (): void => {
    const settle = AutoMovieGeometryRigOperations.prepareResolveHelperFollow({
      bones: [], helpers: rig.helpers, floors: [rig.floor],
    });
    const still: IAutoMoviePose = {
      skeleton: "tongue", root: null, joints: [],
      helpers: rig.helpers.map(({ bone }) => ({ bone, flexion: 0, abduction: 0, twist: 0 })),
    };
    assert.equal(settle(still), still);
  });

  test("rolls the dorsum toward the person's left at roll 1", (): void => {
    const read = humanTonguePosePrepare({
      skeleton: { id: "tongue", bones: [], helpers: rig.helpers },
      tongueMotions: rig.motions,
    });
    const up = (tongue: IAutoMovieHumanTonguePose): AutoMovieVector3Tuple =>
      humanSkeletonMathRotate(
        place(rig, JAW, read(tongue)).get("tongueBlade")!.rotation,
        [0, 1, 0],
      );
    assert.ok(up({ roll: 1 })[2] < -0.3);
    assert.ok(Math.abs(up({ roll: 1 })[2] + up({ roll: -1 })[2]) < 1e-9);
  });

  test("scales slides with the tongue's length and keeps the angles", (): void => {
    const long: IHumanTongueRig = deriveHumanTongueRig(rest(2), 0, JAW);
    assert.equal(long.motions.length, rig.motions.length);
    rig.motions.forEach((m, i: number): void => {
      const n = long.motions[i]!;
      assert.equal(n.joint, m.joint);
      assert.equal(n.flexion, m.flexion);
      for (const key of ["x", "y", "z"] as const)
        assert.ok(Math.abs(n.translation![key] - 2 * m.translation![key]) < 1e-15);
    });
  });

  test("ranges each helper over every field's full motion", (): void => {
    for (const m of rig.motions) {
      const helper = rig.helpers.find((h: IAutoMovieHelperBone): boolean => h.bone === m.joint)!;
      for (const key of ["flexion", "abduction", "twist"] as const) {
        const range = helper.constraint[key];
        if (m[key] === 0) continue;
        assert.ok(range !== null && m[key] >= range.min && m[key] <= range.max, `${m.joint} ${key}`);
      }
      for (const key of ["x", "y", "z"] as const) {
        const v: number = m.translation![key];
        assert.ok(v >= helper.slide!.min[key] && v <= helper.slide!.max[key], `${m.joint} slide ${key}`);
      }
    }
  });

  test("binds the tongue's channels to its helpers, sliding the tip out and lifting it", (): void => {
    const pose = (channel: string): IAutoMovieHelperPose[] => rig.expressionJoints.filter((j) => j.channel === channel).map((j) => ({
      bone: j.joint as IAutoMovieHelperPose["bone"],
      flexion: j.flexion,
      abduction: j.abduction,
      twist: j.twist,
      translation: j.translation ?? null,
    }));
    const tip = place(rig, JAW, pose("tongueOut")).get("tongueTip")!.position;
    const raised = place(rig, JAW, pose("tongueTipUp")).get("tongueTip")!.position;
    const still = place(rig, JAW).get("tongueTip")!.position;
    assert.ok(tip[0] - still[0] > 0.01);
    assert.ok(Math.abs(tip[2] - still[2]) < 1e-12, "tongueOut stays on the midline");
    assert.ok(raised[1] > still[1], "tongueTipUp lifts the tip");
  });

  test("weighs every tongue point bilaterally, the tip to the tip and the root to the root", (): void => {
    const { back, tip, dorsum } = rest();
    const sample = (share: number, y: number, z: number): Map<AutoMovieSkinJoint, number> =>
      rig.weigh([(back + share * (tip - back)) / 1000, y / 1000, z / 1000]);
    const top = (weights: Map<AutoMovieSkinJoint, number>): AutoMovieSkinJoint =>
      [...weights].sort((a, b) => b[1] - a[1])[0]![0];
    for (const share of [0.05, 0.3, 0.5, 0.7, 0.95])
      for (const [y, z] of [
        [dorsum * 0.5, 4],
        [dorsum * 0.8, 1],
        [dorsum * 0.3, 7],
      ] as const) {
        const left = sample(share, y, -z);
        const right = sample(share, y, z);
        assert.ok([...left.values()].some((w: number): boolean => w > 0));
        for (const [joint, w] of left) {
          const mirror = joint.startsWith("left")
            ? (joint.replace(/^left/, "right") as AutoMovieSkinJoint)
            : joint.startsWith("right")
              ? (joint.replace(/^right/, "left") as AutoMovieSkinJoint)
              : joint;
          assert.ok(Math.abs((right.get(mirror) ?? 0) - w) < 1e-12, `${joint} mirrors at ${share}`);
        }
      }
    assert.equal(top(sample(0.97, dorsum * 0.3, 0.5)), "tongueTip");
    assert.ok(["tongueBase", "tongueRoot"].includes(top(sample(0.02, dorsum * 0.4, 1))));
  });
});
