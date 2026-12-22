import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieJointPose, IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareWaterPose } from "./prepareWaterPose";
import { surfaceStroke } from "./surfaceStroke";

const pelvis: Vector = { x: 0, y: 0.95, z: 0.02 };
const standing: Frame = { position: { x: 2, y: 0, z: -1 }, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(50) };
const arms: IAutoMovieJointPose[] = [{ bone: "leftUpperArm", flexion: 5, abduction: 12, twist: 0 }];

function stroke(name: string, entry: Frame, entered: readonly IAutoMovieJointPose[] | undefined, start: number) {
  const { pitchDeg, joints } = surfaceStroke(name)!;
  const at = prepareWaterPose({ entry, entered, pelvis, pitch: pitchDeg, height: 1.2, start, settled: start + 1.5,
    joints: (time) => joints(2 * Math.PI * Math.max(0, time - start) / 1.5) });
  assert.ok(at);
  return at;
}

test("a standing swimmer turns onto the water over the first cycle without a jump", () => {
  const at = stroke("frontCrawl", standing, arms, 3);
  const first = at(3);
  assert.ok(vclose(first.root.position, standing.position, 1e-12));
  assert.ok(Q.angle(first.root.rotation, standing.rotation) < 1e-7);
  assert.deepEqual(first.joints.find(({ bone }) => bone === "leftUpperArm"), arms[0]);
  const hips = (time: number): Vector => Rigid.preparePoint(at(time).root)(pelvis);
  for (const time of [3.2, 3.7, 4.1]) {
    const { velocity, angularVelocity, root } = at(time);
    // Central differences over a tenth of a millisecond.
    const h = 1e-4;
    const before = at(time - h).root, after = at(time + h).root;
    assert.ok(velocity && vclose(velocity, V.scale(V.subtract(after.position, before.position), 0.5 / h), 1e-5));
    const point: Vector = { x: 0, y: 1.6, z: 0 };
    const measured = V.scale(V.subtract(Q.rotateVector(after.rotation, point), Q.rotateVector(before.rotation, point)), 0.5 / h);
    assert.ok(vclose(V.cross(angularVelocity, Q.rotateVector(root.rotation, point)), measured, 1e-5));
    assert.ok(nclose(hips(time).x, hips(3).x, 1e-12) && nclose(hips(time).z, hips(3).z, 1e-12));
  }
  const settled = at(4.5);
  assert.ok(nclose(hips(4.5).y, 1.2 - 0.02, 1e-12));
  assert.deepEqual(settled.joints, surfaceStroke("frontCrawl")!.joints(2 * Math.PI));
});

test("a stroke follows a horizontal stroke on the same heading and in the same place", () => {
  const crawl = stroke("frontCrawl", standing, arms, 0)(1.5);
  const again = stroke("frontCrawl", crawl.root, crawl.joints, 1.5);
  for (const time of [1.5, 2, 3]) {
    assert.ok(vclose(again(time).root.position, crawl.root.position, 1e-12));
    assert.ok(Q.angle(again(time).root.rotation, crawl.root.rotation) < 1e-7);
  }
  const upright = stroke("falter", crawl.root, crawl.joints, 1.5)(3);
  assert.ok(Q.angle(upright.root.rotation, standing.rotation) < 1e-7);
  const supine = stroke("float", crawl.root, crawl.joints, 1.5)(3);
  assert.ok(vclose(Q.rotateVector(supine.root.rotation, { x: 1, y: 0, z: 0 }),
    Q.rotateVector(standing.rotation, { x: 1, y: 0, z: 0 }), 1e-12));
  assert.equal(prepareWaterPose({ entry: { ...standing, rotation: Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90) },
    entered: arms, pelvis, pitch: 90, height: 1.2, start: 0, settled: 1, joints: () => [] }), undefined);
});

test("a swimmer spawned in the water starts in the stroke attitude", () => {
  const { root, joints } = stroke("backstroke", standing, undefined, 0)(0);
  assert.deepEqual(root.position, { ...standing.position, y: 1.2 });
  assert.ok(nclose(Q.angle(root.rotation, standing.rotation), Math.PI / 2, 1e-7));
  assert.deepEqual(joints, surfaceStroke("backstroke")!.joints(0));
});
