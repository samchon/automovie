import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanBody } from "../../body/AutoMovieMotionHumanBody";
import { m1 } from "../../executable/population/human-parameters/internal/m1";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { prepareCloseHumanGrip } from "./prepareCloseHumanGrip";

const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** A body whose pose resolution reads are counted, its readers left native. */
function countedReads(body: IAutoMovieMotionHumanBody): {
  body: IAutoMovieMotionHumanBody;
  reads: () => number;
} {
  let reads: number = 0;
  const resolution: IAutoMovieSkeletonPoseResolution.IRig = body.poseResolution;
  return {
    body: {
      ...body,
      get poseResolution(): IAutoMovieSkeletonPoseResolution.IRig {
        ++reads;
        return resolution;
      },
    },
    reads: () => reads,
  };
}

/** A body whose replaced resolution counts every requested-pose read. */
function replacedReader(body: IAutoMovieMotionHumanBody): {
  body: IAutoMovieMotionHumanBody;
  maps: () => number;
} {
  let maps: number = 0;
  const native: IAutoMovieSkeletonPoseResolution.IRig = body.poseResolution;
  return {
    body: {
      ...body,
      poseResolution: {
        ...native,
        prepareBones: (bones) => {
          const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
            native.prepareBones(bones);
          return {
            ...demand,
            map: (pose: IAutoMoviePose) => {
              ++maps;
              return demand.map(pose);
            },
          };
        },
      },
    },
    maps: () => maps,
  };
}

/** The rest wrist and a bar of a radius laid across its palm, in the world. */
function bar(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  radius: number,
): {
  wrist: IAutoMovieMotionHumanHand.IWrist;
  colliders: IAutoMovieCurlChainUntilContact.ICollider[];
} {
  const bone = `${side}Hand` as const;
  const rest: IAutoMovieResolvedBone = preparePoseBones(body, [bone])({
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  })[AutoMovieEngineBoneIndex[bone]]!;
  const palm: IAutoMovieMotionHumanHand.IFrame = prepareOffset(
    body,
    side,
    "palm",
    "flat",
  )();
  const turn = (v: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(rest.worldRotation, v);
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(turn(palm.normal));
  // The bar lies on the palm across the fingers, square to their direction.
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(normal, turn(palm.forward)),
  );
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.cross(Y, axis);
  const degrees: number =
    (Math.acos(Math.min(1, AutoMovieEngineVector3.dot(Y, axis))) * 180) / Math.PI;
  return {
    wrist: { point: rest.worldPosition, rotation: rest.worldRotation },
    colliders: [
      {
        shape: {
          kind: "capsule",
          id: "bar",
          material: "steel",
          radius,
          halfLength: 0.1,
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        frame: {
          position: AutoMovieEngineVector3.addScaled(
            AutoMovieEngineVector3.add(rest.worldPosition, turn(palm.point)),
            normal,
            radius,
          ),
          rotation: AutoMovieEngineQuaternion.prepareAxisAngle(
            AutoMovieEngineVector3.normalize(pivot),
          )(degrees),
        },
      },
    ],
  };
}

describe("prepareCloseHumanGrip", () => {
  const canonical = AutoMovieHumanCanonicalBody.prepare(m1, {
    id: "m1-power-bar",
    mass: 75,
  });
  const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
    canonical.skeleton,
    canonical.profile,
  );
  const radii: readonly number[] = [0.012, 0.016, 0.02];

  for (const side of ["left", "right"] as const) {
    test(`binds each ${side} knuckle once and wraps every bar without pose reads`, () => {
      const counted = countedReads(body);
      const close = prepareCloseHumanGrip(counted.body, side, "power");
      const bars = radii.map((radius: number) => bar(body, side, radius));
      // The first bar binds the four knuckles: one resolution read each, and
      // no posed reader is prepared for the probes.
      const unbound: number = counted.reads();
      const first: IAutoMovieMotionHumanGrip.ICloseResult = close(
        bars[0]!.wrist,
        bars[0]!.colliders,
      );
      const prepared: number = counted.reads();
      assert.equal(prepared - unbound, 4);
      const results: IAutoMovieMotionHumanGrip.ICloseResult[] = [];
      // Repeated, reversed and interleaved wraps read no further pose.
      for (const at of [0, 1, 2, 2, 1, 0, 1, 0, 2]) {
        const { wrist, colliders } = bars[at]!;
        results[at] = close(wrist, colliders);
      }
      assert.equal(counted.reads(), prepared);
      assert.deepEqual(results[0], first);

      // A replaced reader takes the posed fallback: two requested-pose reads
      // per wrapping finger, and the same closure bit for bit.
      const replaced = replacedReader(body);
      const fallback = prepareCloseHumanGrip(replaced.body, side, "power");
      // The first wrap also prepares the bar start's lazy readers once.
      fallback(bars[0]!.wrist, bars[0]!.colliders);
      // Each digit's curl reads the pose once whether or not a bar is wrapped.
      const unwrapped: number = replaced.maps();
      fallback(bars[0]!.wrist, []);
      const curls: number = replaced.maps() - unwrapped;
      radii.forEach((_: number, at: number) => {
        const before: number = replaced.maps();
        const { wrist, colliders } = bars[at]!;
        assert.deepEqual(fallback(wrist, colliders), results[at]);
        assert.equal(replaced.maps() - before - curls, 2 * 4);
      });
    });
  }

  test("starts a grip without a bar from the given angles", () => {
    const counted = countedReads(body);
    const close = prepareCloseHumanGrip(counted.body, "left", "power");
    const prepared: number = counted.reads();
    const { wrist } = bar(body, "left", 0.016);
    close(wrist, []);
    close(wrist, []);
    // No bar lies on the palm, so no knuckle is ever bound.
    assert.equal(counted.reads(), prepared);
  });

  test("a power grip on a pull loop starts no digit deeper than the shoe's own parts", () => {
    // The stage shoe's eight parts in its own frame (sole, uppers, toe and
    // heel walls, the stays and the 26 mm pull bar 4 mm behind the heel
    // wall), placed as the wardrobe scene's take 2 places it, and the left
    // wrist its power grip on the pull takes there. The heel wall is a slab
    // beside the pull, not one held against the palm, so it puts no stop in
    // the fingers' path around the pull.
    const turn = (x: number, z: number, w: number) =>
      AutoMovieEngineQuaternion.normalize({ x, y: 0, z, w });
    const at = (x: number, y: number, z: number, rotation = turn(0, 0, 1)) => ({
      position: { x, y, z },
      rotation,
    });
    const box = (id: string, half: IAutoMovieVector3, transform: ReturnType<typeof at>) =>
      ({ kind: "box", id, material: "leather", transform, halfExtents: half }) as const;
    const rod = (id: string, radius: number, halfLength: number, transform: ReturnType<typeof at>) =>
      ({ kind: "capsule", id, material: "leather", transform, radius, halfLength }) as const;
    const stay = turn(-0.12155, 0, 0.99259);
    const shapes = [
      box("sole", { x: 0.0735, y: 0.006, z: 0.182 }, at(0, 0.006, 0)),
      box("left-upper", { x: 0.006, y: 0.0225, z: 0.182 }, at(0.0675, 0.0345, 0)),
      box("right-upper", { x: 0.006, y: 0.0225, z: 0.182 }, at(-0.0675, 0.0345, 0)),
      box("toe", { x: 0.0615, y: 0.0225, z: 0.006 }, at(0, 0.0345, 0.176)),
      box("heel", { x: 0.0615, y: 0.0225, z: 0.006 }, at(0, 0.0345, -0.176)),
      rod("left-pull-stay", 0.006, 0.04166, at(0.03, 0.08075, -0.1875, stay)),
      rod("right-pull-stay", 0.006, 0.04166, at(-0.03, 0.08075, -0.1875, stay)),
      rod("pull", 0.013, 0.017, at(0, 0.127, -0.199, turn(0, -0.70711, 0.70711))),
    ];
    const prop = at(0.43, 0.73, 0.25);
    const colliders: IAutoMovieCurlChainUntilContact.ICollider[] = shapes.map((shape) => ({
      shape,
      frame: prop,
    }));
    const wrist: IAutoMovieMotionHumanHand.IWrist = {
      point: { x: 0.43, y: 0.91386, z: 0.04859 },
      rotation: AutoMovieEngineQuaternion.normalize({
        x: -0.2706,
        y: 0.65328,
        z: 0.2706,
        w: -0.65328,
      }),
    };
    const { gaps } = prepareCloseHumanGrip(body, "left", "power")(wrist, colliders);
    // A digit can start inside a part by no more than the part's own half
    // thickness, the pull's 13 mm radius the thickest of them.
    for (const [digit, gap] of Object.entries(gaps))
      assert.ok((gap ?? 0) >= -0.013, `${digit} starts ${(-1000 * gap!).toFixed(1)} mm inside`);
  });
});
