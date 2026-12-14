import { nclose } from "@automovie/config";
import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import type { TrajectoryLimbSwivelsReader } from "./TrajectoryLimbSwivelsReader";
import { humanArmTrajectoryGrid } from "../arm-trajectory/humanArmTrajectoryGrid";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { trajectoryLimbSwivelsSwivels } from "./trajectoryLimbSwivelsSwivels";

describe("trajectoryLimbSwivelsSwivels", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const stand = prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0);

  test("continues prescribed entry swivels across the span, clamps outside seconds, and reuses grid samples without rereading posture", () => {
    const postureAt = (t: number): IAutoMovieMotionHumanPosture => ({
      ...stand,
      root: { ...stand.root, y: stand.root.y - 0.05 * t },
    });
    const times = humanArmTrajectoryGrid({
      start: 0,
      end: 0.25,
      ready: 0,
      relax: 0,
      knots: [],
    });
    const postures = times.map(postureAt);

    let postureReads: number = 0;
    const reader: TrajectoryLimbSwivelsReader = requireMotionValue(trajectoryLimbSwivelsSwivels({
      body,
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        ++postureReads;
        return postureAt(t);
      },
      limbs: ["leftLeg", "rightLeg"],
      span: { start: 0, end: 0.25 },
      grid: { times, postures },
    }));

    // All grid knots matched prepared samples, and sampling performs zero preparation reads.
    assert.equal(postureReads, 0);

    const startSeeds = reader(0);
    const midSeeds = reader(0.125);
    const endSeeds = reader(0.25);
    assert.ok(startSeeds.leftLeg !== undefined && startSeeds.rightLeg !== undefined);
    assert.ok(endSeeds.leftLeg !== undefined && endSeeds.rightLeg !== undefined);
    assert.deepEqual(reader(-1), startSeeds);
    assert.deepEqual(reader(2), endSeeds);
    assert.deepEqual(reader(0.125), midSeeds);
    // Left-limb swivel seeds are expressed in their mirror image (right-side convention),
    // so a bilaterally symmetric stance yields matching left and right leg swivels.
    assert.equal(startSeeds.leftLeg.branch, startSeeds.rightLeg.branch);
    assert.ok(nclose(startSeeds.leftLeg.swivel, startSeeds.rightLeg.swivel, 1e-5));
    assert.equal(endSeeds.leftLeg.branch, endSeeds.rightLeg.branch);
    assert.ok(nclose(endSeeds.leftLeg.swivel, endSeeds.rightLeg.swivel, 1e-5));
    assert.equal(postureReads, 0);
  });

  test("reuses one root-local arm fit across a rigidly translating and turning ride", () => {
    let fits: number = 0;
    const origResolve = body.poseResolution;
    const trackedBody: IAutoMovieMotionHumanBody = {
      ...body,
      poseResolution: {
        ...origResolve,
        prepareBones: (requested) => {
          const inner = origResolve.prepareBones(requested);
          return {
            ...inner,
            map: (pose) => {
              ++fits;
              return inner.map(pose);
            },
          };
        },
      },
    };
    const localPoint = { x: 0.25, y: 0.15, z: 0.35 };
    const localBend = { x: 0.35, y: 0.0, z: 0.1 };
    const postureAt = (t: number): IAutoMovieMotionHumanPosture => {
      const yaw: number = 40 * t;
      const q = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw);
      const root = { x: stand.root.x + 1.5 * t, y: stand.root.y, z: stand.root.z + 2.0 * t };
      return {
        ...stand,
        root,
        yaw,
        limbs: {
          rightArm: {
            point: AutoMovieEngineVector3.add(root, AutoMovieEngineQuaternion.rotateVector(q, localPoint)),
            bend: AutoMovieEngineVector3.add(root, AutoMovieEngineQuaternion.rotateVector(q, localBend)),
          },
        },
      };
    };
    const reader = requireMotionValue(trajectoryLimbSwivelsSwivels({
      body: trackedBody,
      posture: postureAt,
      limbs: ["rightArm"],
      span: { start: 0, end: 1 },
    }));
    const first = reader(0).rightArm!;
    const last = reader(1).rightArm!;
    assert.equal(first.branch, last.branch);
    assert.ok(nclose(first.swivel, last.swivel, 1e-4));
    // A single root-local fit needs far fewer FK calls than fitting all 25+ grid knots.
    assert.ok(fits < 100, `expected one root-local fit, saw ${fits} FK maps`);
  });
});
