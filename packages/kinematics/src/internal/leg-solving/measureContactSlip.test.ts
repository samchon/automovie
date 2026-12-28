import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createContext } from "../motion-measuring/createContext";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { drawWheel } from "../test/drawWheel";
import { playStated } from "../test/playStated";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { wishFrame } from "../test/wishFrame";
import { auditContactSamples } from "./auditContactSamples";
import { measureContactSlip } from "./measureContactSlip";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const IDENTITY_Q = { x: 0, y: 0, z: 0, w: 1 };

function rotX(radians: number) {
  const half: number = 0.5 * radians;
  return { x: AutoMovieGeometryMath.sin(half), y: 0, z: 0, w: AutoMovieGeometryMath.cos(half) };
}

function rotY(radians: number) {
  const half: number = 0.5 * radians;
  return { x: 0, y: AutoMovieGeometryMath.sin(half), z: 0, w: AutoMovieGeometryMath.cos(half) };
}

describe("measureContactSlip", (): void => {
  test.each([8, 16])("%i fixed patches transform each endpoint once and keep all candidate speeds", (count) => {
    let transforms = 0;
    const pose = (z: number) => ({
      position: { x: 0, y: 0, z },
      get rotation() { ++transforms; return IDENTITY_Q; },
    });
    for (let i = 1; i <= count; ++i) {
      const local = { x: -0, y: -0.25, z: i / 16 };
      const result = measureContactSlip({
        from: pose(0), to: pose(0.25), normal: UP, duration: 0.125,
        fromLocal: local, toLocal: { ...local }, candidates: [local, { ...local }],
      });
      assert.equal(result.materialSlipSpeed, 2);
      assert.equal(result.patchMigrationDistance, 0);
      assert.equal(result.maxCandidateSpeed, 2);
      assert.equal(result.candidateEvaluations, 2);
    }
    assert.equal(transforms, 2 * count);
    // Addition can overflow even when both endpoints are finite.
    const huge = { x: Number.MAX_VALUE, y: 0, z: 0 };
    const overflow = measureContactSlip({
      from: pose(0), to: pose(0), normal: UP, duration: 1, fromLocal: huge, toLocal: huge,
    });
    assert.ok(Number.isNaN(overflow.materialSlipDistance));
  });

  test("pure rolling separates contact-patch migration from near-zero material slip", (): void => {
    // Cylinder of radius R = 0.25 m rolling along +z by angle dTheta = 0.08 rad without slip.
    // Right-hand rotation +dTheta about +x moves bottom local point (0, -R, 0) backward by -R*dTheta
    // along z, canceling the center's forward translation +R*dTheta.
    const r: number = 0.25;
    const dTheta: number = 0.08;
    const dt: number = 1 / 24;
    const from: IAutoMovieRigidTransform = {
      position: { x: 0, y: r, z: 0 },
      rotation: IDENTITY_Q,
    };
    const to: IAutoMovieRigidTransform = {
      position: { x: 0, y: r, z: r * dTheta },
      rotation: rotX(dTheta),
    };
    const fromLocal: IAutoMovieVector3 = { x: 0, y: -r, z: 0 };
    // Local point that sits at the bottom after rotation +dTheta about +x: R_x(-dTheta) * (0, -r, 0).
    const toLocal: IAutoMovieVector3 = {
      x: 0,
      y: -r * AutoMovieGeometryMath.cos(dTheta),
      z: r * AutoMovieGeometryMath.sin(dTheta),
    };

    const result = measureContactSlip({
      from,
      to,
      fromLocal,
      toLocal,
      normal: UP,
      duration: dt,
    });

    // Naive patch displacement equals the full rolling advance R * dTheta = 0.02 m.
    assert.ok(Math.abs(result.patchDisplacementDistance - r * dTheta) < 1e-5);
    // True material slip at midpoint w = (u + v)/2 is O(dTheta^3) (~2.1e-5 m << 0.02 m),
    // while contact-patch migration accounts for > 99.8% of the patch displacement.
    assert.ok(result.materialSlipDistance < 1e-4, `expected near-zero material slip, got ${result.materialSlipDistance}`);
    assert.ok(Math.abs(result.patchMigrationDistance - r * dTheta) < 1e-4);
    // Exact vector identity: materialSlip + patchMigration === patchDisplacement.
    assert.ok(Math.abs(result.materialSlip.z + result.patchMigration.z - result.patchDisplacement.z) < 1e-15);
  });

  test("pure linear sliding attributes 100% of displacement to material slip and zero to migration", (): void => {
    const dt: number = 1 / 24;
    const slide: number = 0.05;
    const from: IAutoMovieRigidTransform = { position: { x: 0, y: 0.1, z: 0 }, rotation: IDENTITY_Q };
    const to: IAutoMovieRigidTransform = { position: { x: 0, y: 0.1, z: slide }, rotation: IDENTITY_Q };
    const sole: IAutoMovieVector3 = { x: 0, y: -0.1, z: 0 };

    const result = measureContactSlip({
      from,
      to,
      fromLocal: sole,
      toLocal: sole,
      normal: UP,
      duration: dt,
      candidates: [
        { x: 0, y: -0.1, z: -0.12 },
        { x: 0, y: -0.1, z: 0.12 },
      ],
    });

    assert.ok(Math.abs(result.materialSlipDistance - slide) < 1e-12);
    assert.ok(result.patchMigrationDistance < 1e-12);
    assert.ok(Math.abs(result.materialSlipSpeed - slide / dt) < 1e-12);
    assert.ok(Math.abs(result.maxCandidateSpeed - slide / dt) < 1e-12);
    assert.equal(result.candidateEvaluations, 2);
  });

  test("spin-in-place yields zero centroid slip while maxCandidateSpeed catches edge rub linearly", (): void => {
    // Sole rotates by 0.2 rad about +y in place around its centroid.
    const dt: number = 1 / 24;
    const yaw: number = 0.2;
    const halfLength: number = 0.15;
    const from: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_Q };
    const to: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: rotY(yaw) };
    const center: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const candidates: readonly IAutoMovieVector3[] = Array.from({ length: 16 }, (_, i) => ({
      x: 0,
      y: 0,
      z: -halfLength + (2 * halfLength * i) / 15,
    }));

    const result = measureContactSlip({
      from,
      to,
      fromLocal: center,
      toLocal: center,
      normal: UP,
      duration: dt,
      candidates,
    });

    // Centroid has zero slip and zero migration (centroid-only check misses this spin!).
    assert.ok(result.materialSlipDistance < 1e-12);
    assert.ok(result.patchMigrationDistance < 1e-12);
    // Edge vertices move by chord length 2 * halfLength * sin(yaw / 2).
    const expectedEdgeSpeed: number = (2 * halfLength * AutoMovieGeometryMath.sin(0.5 * yaw)) / dt;
    assert.ok(Math.abs(result.maxCandidateSpeed - expectedEdgeSpeed) < 1e-12);
    assert.equal(result.candidateEvaluations, candidates.length);
  });
});

test.each([8, 16])("rig motion audit follows material speed over %i played intervals", (size) => {
  const seconds = Array.from({ length: size + 1 }, (_, i) => i / size);
  for (const [kind, base, turn, expected] of [
    ["cylinder", 0, -360 / Math.PI, 0],
    ["box", 0, 0, 1],
    ["box", 1, 0, 0],
  ] as const) {
    const played = playStated({
      end: 1,
      instants: { release: 0.25, middle: 0.5, return: 0.75 },
      bodies: [
        { id: "deck", rig: GROUND_RIG, place: [[0, base], 0, 0] },
        { id: "cart", rig: drawWheel({ kind, radius: 0.5 }), place: [[0, 1], 0.5, 0], values: { hub: [0, turn] } },
      ],
      statements: [
        { type: "relation", id: "early", meet: "surfaces", during: spanOf(atMoment("start"), atMoment("release")),
          a: onBody("deck", "top"), b: onBody("cart", "tread") },
        wishFrame({ id: "track", of: onBody("deck", "top"), when: { type: "moment", at: atMoment("middle") },
          hold: { x: base / 2 } }),
        { type: "relation", id: "late", meet: "surfaces", during: spanOf(atMoment("return")),
          a: onBody("deck", "top"), b: onBody("cart", "tread") },
      ],
    });
    const context = createContext(played, null);
    const audit = (statement: number) => auditContactSamples({ context, statement, seconds, breaks: [0.125, 0.5] });
    const rows = [...audit(played.numberOf("early")), ...audit(played.numberOf("late"))];
    assert.deepEqual(rows.map(({ start, end }) => [start, end]), [[0, 0.125], [0.125, 0.25], [0.75, 1]]);
    for (const row of rows) {
      assert.equal(row.reason, undefined);
      assert.ok(Math.abs(row.peakSpeed! - expected) < 1e-12, JSON.stringify(row));
      assert.ok(Math.abs(row.distance! - (row.end - row.start) * expected) < 1e-12);
    }
    assert.ok(audit(-1)[0]?.reason);
  }
});
