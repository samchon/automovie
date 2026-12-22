import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { footBend } from "./footBend";
import { pitchFoot } from "./pitchFoot";

const thigh: number = 0.43, shin: number = 0.41;
const toe: Vector = { x: 0.01, y: -0.08, z: 0.19 };

/** Ankle flexion and lateral shin twist of the two-link fit, in degrees. */
function ankle(hip: Vector, foot: Frame): { flexion: number; twist: number } {
  const ray: Vector = V.subtract(foot.position, hip);
  const length: number = V.length(ray);
  const along: number = (length * length + (thigh - shin) * (thigh + shin)) / (2 * length);
  const d: Vector = V.normalize(ray);
  const pole: Vector = V.subtract(footBend(hip, foot, thigh, shin, V.add(hip, { x: 0, y: 0, z: 1 })), hip);
  const across: Vector = V.normalize(V.addScaled(pole, d, -V.dot(pole, d)));
  const knee: Vector = V.addScaled(V.addScaled(hip, d, along), across, Math.sqrt(thigh * thigh - along * along));
  const inverse = Q.inverse(foot.rotation);
  const shank: Vector = Q.rotateVector(inverse, V.normalize(V.subtract(knee, foot.position)));
  const upper: Vector = Q.rotateVector(inverse, V.normalize(V.subtract(hip, knee)));
  const flexion: number = Math.atan2(shank.z, shank.y);
  // The knee axis stays perpendicular to the shin's forward direction.
  const normal: Vector = V.normalize(V.cross(upper, shank));
  return { flexion: flexion / Q.DEG2RAD, twist: Math.asin(V.dot(normal, { x: 0, y: -Math.sin(flexion), z: Math.cos(flexion) })) / Q.DEG2RAD };
}

test("a folding leg raises the heel about the kept sole point until the ankle rests at its limit", () => {
  const yaw = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(35);
  const place = Rigid.prepareCompose({ position: { x: 3, y: 0.4, z: -2 }, rotation: yaw });
  for (const offset of [-0.09, 0, 0.06])
    for (const [height, ahead] of [[0.72, 0.1], [0.6, 0.05], [0.5, 0.2], [0.45, -0.05]] as const) {
      const foot: Frame = place({ position: { x: 0, y: 0.08, z: 0 }, rotation: Q.identity() });
      const hip: Vector = place({ position: { x: offset, y: 0.08 + height, z: ahead }, rotation: Q.identity() }).position;
      const label: string = `${offset} ${height} ${ahead}`;
      assert.ok(ankle(hip, foot).flexion > 20, label);
      const result = pitchFoot(hip, foot, thigh, shin, toe, 20);
      assert.ok(vclose(Rigid.preparePoint(result)(toe), Rigid.preparePoint(foot)(toe), 1e-12), label);
      assert.ok(result.position.y > foot.position.y, label);
      const { flexion, twist } = ankle(hip, result);
      assert.ok(nclose(flexion, 20, 1e-9), `${label}: ${flexion}`);
      assert.ok(nclose(twist, 0, 1e-9), `${label}: ${twist}`);
      // Pitching again changes nothing, so a limit met by one span is met by the next.
      assert.ok(vclose(pitchFoot(hip, result, thigh, shin, toe, 20).position, result.position, 1e-9), label);
    }
});

test("an ankle inside its limit keeps the authored foot", () => {
  const foot: Frame = { position: { x: 0, y: 0.08, z: 0 }, rotation: Q.identity() };
  assert.equal(pitchFoot({ x: 0.02, y: 0.9, z: 0.1 }, foot, thigh, shin, toe, 20), foot);
  assert.equal(pitchFoot({ x: 0.02, y: 0.8, z: -0.2 }, foot, thigh, shin, toe, 20), foot);
});
