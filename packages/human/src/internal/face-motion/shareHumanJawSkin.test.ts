import { AutoMovieGeometryMath, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareHumanLipOpening } from "../skin-rig/prepareHumanLipOpening";
import { prepareHumanOralTransfer } from "../skin-rig/prepareHumanOralTransfer";
import { drawHumanTestChin } from "../test/skin-rig/drawHumanTestChin";
import { readHumanFaceRegion } from "./readHumanFaceRegion";
import { createHumanFaceSheet } from "../test/skin-rig/createHumanFaceSheet";
import { shareHumanJawSkin } from "./shareHumanJawSkin";

const STRIDE: number = 8;

describe("shareHumanJawSkin", (): void => {
  /** The shares of the head, the jaw and the neck after the law, when the neck holds `neck` of all. */
  function share(neck: number): {
    sheet: ReturnType<typeof createHumanFaceSheet>;
    of: (joint: "head" | "jaw" | "neck", v: number) => number;
  } {
    const sheet: ReturnType<typeof createHumanFaceSheet> = createHumanFaceSheet();
    const palette: ("head" | "jaw" | "neck")[] = ["head", "jaw", "neck"];
    const count: number = sheet.region.vertices.length;
    const boneIndices: number[] = new Array<number>(STRIDE * count).fill(0);
    const weights: number[] = new Array<number>(STRIDE * count).fill(0);
    for (let v: number = 0; v < count; ++v) {
      weights[STRIDE * v] = 1 - neck;
      boneIndices[STRIDE * v + 1] = 2;
      weights[STRIDE * v + 1] = neck;
    }
    shareHumanJawSkin(
      { ...sheet.region, head: new Float64Array(count).fill(1 - neck) },
      { positions: sheet.positions, palette, boneIndices, weights },
      sheet.stations,
    );
    return {
      sheet,
      of: (joint: "head" | "jaw" | "neck", v: number): number => {
        let sum: number = 0;
        for (let k: number = STRIDE * v; k < STRIDE * (v + 1); ++k)
          if (boneIndices[k] === palette.indexOf(joint)) sum += weights[k]!;
        return sum;
      },
    };
  }

  const still = share(0);

  test("keeps the skull's skin still and gives the chin and the lower lip to the jaw", (): void => {
    const { sheet: { find }, of } = still;
    assert.equal(of("jaw", find(1590, 0)), 0);
    assert.ok(of("jaw", find(1508, 0, 1)) < 1e-9);
    assert.ok(of("jaw", find(1508, 0, -1)) > 1 - 1e-9);
    assert.ok(of("jaw", find(1450, 0)) > 0.9);
  });

  test("joins both lips at the corner of the mouth", (): void => {
    const { sheet: { find }, of } = still;
    const corner: number = of("jaw", find(1508, 26));
    assert.ok(corner > 0.1 && corner < 0.9);
    assert.ok(Math.abs(of("jaw", find(1508, 24, 1)) - of("jaw", find(1508, 24, -1))) < 0.05);
  });

  test("reaches a row whose slots are all taken", (): void => {
    const sheet: ReturnType<typeof createHumanFaceSheet> = createHumanFaceSheet();
    const count: number = sheet.region.vertices.length;
    const others: string[] = Array.from({ length: STRIDE - 1 }, (_, k: number): string => `other${k}`);
    const boneIndices: number[] = Array.from({ length: STRIDE * count }, (_, i: number): number => i % STRIDE === 0 ? 0 : i % STRIDE + 1);
    const weights: number[] = Array.from({ length: STRIDE * count }, (_, i: number): number => i % STRIDE === 0 ? 1 - 0.001 * (STRIDE - 1) : 0.001);
    shareHumanJawSkin(
      { ...sheet.region, head: new Float64Array(count).fill(1 - 0.001 * (STRIDE - 1)) },
      { positions: sheet.positions, palette: ["head", "jaw", ...others], boneIndices, weights },
      sheet.stations,
    );
    const row: number = STRIDE * sheet.find(1508, 0, -1);
    assert.equal(boneIndices[row], 1);
    assert.ok(Math.abs(weights[row]! - 0.993) < 1e-9);
    assert.ok(Math.abs(weights.slice(row, row + STRIDE).reduce((a, b) => a + b) - 1) < 1e-12);
  });

  test("divides only what the head held", (): void => {
    const { sheet: { region, find }, of } = share(0.5);
    for (const v of region.vertices) {
      assert.equal(of("neck", v), 0.5);
      assert.ok(Math.abs(of("head", v) + of("jaw", v) - 0.5) < 1e-12);
    }
    assert.ok(Math.abs(of("jaw", find(1508, 0, -1)) - 0.5) < 1e-9);
  });
});

/** Use the same sections as the rigid lip control. Change only how much of the turn each point takes. */
test.each(["averageWoman", "averageMan"] as const)("the weighted chin of %s keeps one lower contour through jaw transfer", (name) => {
  const { mouth, faceLandmarks, points, positions, sides, jaw, open, contact, indices, contour } = drawHumanTestChin(name);
  const palette = ["head", "jaw"];
  const boneIndices = new Array<number>(STRIDE * points.length).fill(0);
  const weights = new Array<number>(boneIndices.length).fill(0);
  for (let i = 0; i < weights.length; i += STRIDE) weights[i] = 1;
  const skin = { positions, palette, boneIndices, weights };
  const region = readHumanFaceRegion({
    ...skin, indices, rimSides: sides, lipContact: contact, stations: faceLandmarks,
    owners: ["head"], coordinates: new Float64Array(positions.length),
  });
  shareHumanJawSkin(region, skin, faceLandmarks);
  const prior = new Float64Array(points.length);
  for (let i = 0; i < boneIndices.length; ++i)
    if (boneIndices[i] === 1) prior[Math.floor(i / STRIDE)]! += weights[i]!;

  const [px, py] = jaw.pivot;
  const rest: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  function pose(degrees: number) {
    const angle = degrees * Math.PI / 180;
    const cos = AutoMovieGeometryMath.cos(angle), sin = AutoMovieGeometryMath.sin(angle);
    const frame: IAutoMovieRigidTransform = {
      rotation: { x: 0, y: 0, z: -AutoMovieGeometryMath.sin(angle / 2), w: AutoMovieGeometryMath.cos(angle / 2) },
      position: { x: px - px * cos - py * sin, y: py - py * cos + px * sin, z: 0 },
    };
    return (share: number) => AutoMovieGeometryRigidTransform.blend([rest, frame], [1 - share, share]);
  }
  const channel = pose(open.flexion);
  const rigid = AutoMovieGeometryRigidTransform.preparePoint(channel(1));
  const lining = new Uint8Array(points.length);
  const lip = prepareHumanLipOpening(mouth, sides, contact, positions, lining, () => {}, jaw.pivot, region.lipSides)(
    open, jaw.flexionLimit,
  );
  const soft = new Float64Array(positions.length);
  const opening = new Float64Array(positions.length);
  points.forEach(([x, y, z], i) => {
    const turned = AutoMovieGeometryRigidTransform.preparePoint(channel(prior[i]!))({ x, y, z });
    lip(i, points[i]!, [turned.x, turned.y, turned.z], soft);
    opening[3 * i] = turned.x - x + soft[3 * i]!;
    opening[3 * i + 1] = turned.y - y + soft[3 * i + 1]!;
    opening[3 * i + 2] = turned.z - z + soft[3 * i + 2]!;
  });
  const transfer = prepareHumanOralTransfer({
    positions, indices, mouth, lining, attached: lining, pivot: jaw.pivot, jawWeights: prior, opening,
  });
  assert.ok(transfer);
  const bound = prior.slice();
  transfer.bind((i, share) => { bound[i] = share; });
  const filtered = opening.slice();
  transfer.apply(filtered, (p, out) => {
    const q = rigid({ x: p[0]!, y: p[1]!, z: p[2]! });
    out[0] = q.x;
    out[1] = q.y;
    out[2] = q.z;
  });
  const failures = [];
  for (const [stage, shares, shift] of [["jaw", prior, null], ["lip", prior, opening], ["transfer", bound, filtered]] as const) {
    // Convert the channel's displacement to the rest frame of each blend before driving it to the limit.
    const offsets = points.map(([x, y, z], i) => {
      if (!shift) return rest.position;
      const frame = channel(shares[i]!);
      const at = AutoMovieGeometryRigidTransform.preparePoint(frame)({ x, y, z });
      return AutoMovieGeometryRigidTransform.prepareLocalDirection(frame)({
        x: x + shift[3 * i]! - at.x, y: y + shift[3 * i + 1]! - at.y, z: z + shift[3 * i + 2]! - at.z,
      });
    });
    for (const flexion of [open.flexion, jaw.flexionLimit]) {
      const turn = pose(flexion);
      const scale = flexion / open.flexion;
      const posed = points.map(([x, y, z], i) => {
        const delta = offsets[i]!;
        return AutoMovieGeometryRigidTransform.preparePoint(turn(shares[i]!))({ x: x + scale * delta.x, y: y + scale * delta.y, z: z + scale * delta.z });
      });
      for (const elevation of [0, 45]) {
        const view = elevation * Math.PI / 180;
        const height = (i: number) => 1000 * ((posed[i]!.y - py) * AutoMovieGeometryMath.cos(view) - (posed[i]!.x - px) * AutoMovieGeometryMath.sin(view));
        const { profile, turns, samples } = contour(height, (i) => posed[i]!.z);
        if (profile.slice(1).some((h, i) => h < profile[i]! - 0.1) || turns.some((t) => Math.abs(t) >= 17))
          failures.push({
            stage, flexion, elevation, profile, turns,
            support: samples.map(({ a, i, t }) => {
              const restAt = points[a]!.map((v, j) => 1000 * (v + t * (points[i]![j]! - v)));
              const weight = shares[a]! + t * (shares[i]! - shares[a]!);
              return [restAt, weight];
            }),
          });
      }
    }
  }
  if (failures.length) assert.fail(JSON.stringify({ failures, stations: faceLandmarks }));
});
