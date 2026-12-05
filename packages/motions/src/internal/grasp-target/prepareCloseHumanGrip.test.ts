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

import { assert, describe, test } from "../../../../../test/src/support/unit";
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
});
