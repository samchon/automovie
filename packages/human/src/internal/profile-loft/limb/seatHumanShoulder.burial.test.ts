import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanTestShoulder } from "../../test/skin-rig/createHumanTestShoulder";
import { readHumanShoulderWall } from "./readHumanShoulderWall";
import { seatHumanShoulder } from "./seatHumanShoulder";
import { tautHumanShoulder } from "./tautHumanShoulder";

type Point = AutoMovieVector3Tuple;

// A cylinder of radius 45 mm meets a flat support 20 mm beyond its
// front and back. The shoulder still supplies its own quadratic dive.
function shoulder(factor: number) {
  const { trunk, rows, joints, body, half } = createHumanTestShoulder(factor);
  const skin = tautHumanShoulder(readHumanShoulderWall(trunk)!, rows, joints, body, half)!;
  const seat = (seam: typeof skin.seam, wall: number, plane = skin.plane, taut: typeof skin.taut = () => 65) =>
    seatHumanShoulder(rows, {
      ...skin, seam, plane, weight: () => 1, taut, over: () => () => wall,
    }, [], joints, body, half);
  return { rows, seat };
}

// A level cut falls one millimetre for every two out towards the deltoid.
const incline = ([x]: Point): number => 65 + (120 - x) / 2;

test("the exposed pectoral fold follows an inclined support without a reversing chord", () => {
  for (const factor of [1, 2]) {
    const { seat } = shoulder(factor);
    const row = seat(() => 20, 65, undefined, incline)[8 * factor]!;
    // Compare the same 7.5 degree spans on both grids. Check the whole
    // inner quarter so a corner shifted to the next bearing still fails.
    for (let k = factor; k < 12 * factor; k += factor) {
      const here = row[k]!;
      const before = AutoMovieGeometrySolidVector.sub(here, row[k - factor]!);
      const after = AutoMovieGeometrySolidVector.sub(row[k + factor]!, here);
      assert.ok(AutoMovieGeometrySolidVector.dot(before, after) > 0, String([factor, k, before, after]));
    }
    assert.equal(row[12 * factor]![2], 65);
  }
});

test("a round pectoral section takes half the available lift halfway along either flank", () => {
  for (const factor of [1, 2]) {
    const { rows, seat } = shoulder(factor);
    const i: number = 8 * factor;
    const row = seat(() => 20, 65)[i]!;
    // Equal chords from the side to the 45 degree bearing. At the
    // bisector a symmetric transition splits the gap in half.
    for (const k of [3 * factor, 21 * factor]) {
      const lift: number = row[k]![2] - rows[i]![k]![2];
      const gap: number = 65 - row[k]![2];
      assert.ok(lift > 0 && Math.abs(lift - gap) < 1e-10, String([factor, k, lift, gap]));
    }
    assert.equal(row[8 * factor]![2], 65);
  }
});

test("the pectoral transition ends between bearings on a half-step section", () => {
  for (const factor of [1, 2]) {
    const { trunk, rows, joints, body, half } = createHumanTestShoulder(factor);
    const skin = tautHumanShoulder(readHumanShoulderWall(trunk)!, rows, joints, body, half)!;
    const offset = rows.map((row) => row.map((p, k) => AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(p, row[(k + 1) % row.length]!), 0.5)));
    const drawn = seatHumanShoulder(offset, {
      ...skin, seam: () => 20, weight: () => 1, taut: (_, sign) => sign > 0 ? 65 : 0,
    }, [], joints, body, half);
    const i: number = 8 * factor;
    const k: number = 6 * factor;
    // The bearings straddle 45 degrees. The last one inside the
    // transition cannot take the whole lift, even on the finer grid.
    assert.ok(drawn[i]![k - 1]![2] < 65);
    assert.equal(drawn[i]![k]![2], 65);
    // The other side of zero lies across the circular indexing seam.
    assert.deepEqual(drawn[i]!.at(-1), offset[i]!.at(-1));
  }
});

test("moving a bearing across a falling support adds no axial peak or turned triangle", () => {
  for (const factor of [1, 2]) {
    const { trunk, rows, joints, body, half } = createHumanTestShoulder(factor);
    const skin = tautHumanShoulder(readHumanShoulderWall(trunk)!, rows, joints, body, half)!;
    const i: number = 8 * factor;
    // Move the indexing by one bearing without changing the cylinder.
    // Across the change the arm rises and stays level while the support
    // falls uniformly. Neither has a peak at the change of bearing.
    const shifted = rows.map((row, j) => j < i ? row : [...row.slice(1), row[0]!]);
    const drawn = seatHumanShoulder(shifted, {
      ...skin, seam: () => 20, weight: () => 1, taut: ([, y]) => 65 + (y - 120) / 2,
    }, [], joints, body, half);
    const k: number = 3 * factor;
    const before: number = drawn[i - 1]![k]![2];
    const at: number = drawn[i]![k]![2];
    const after: number = drawn[i + 1]![k]![2];
    assert.ok(before < after && before < at && at < after, String([factor, before, at, after]));
    // Test the four corners of each cell around the moving support,
    // including both possible diagonals and the wrap at the side.
    for (let j = i - 2; j <= i + 2; ++j) for (let c = 0; c < rows[j]!.length; ++c)
      for (const side of [-1, 1]) for (const step of [-1, 1]) {
        const n: number = rows[j]!.length;
        const face = (grid: typeof rows): Point => AutoMovieGeometrySolidVector.cross(
          AutoMovieGeometrySolidVector.sub(grid[j + step]![c]!, grid[j]![c]!),
          AutoMovieGeometrySolidVector.sub(grid[j]![(c + side + n) % n]!, grid[j]![c]!),
        );
        assert.ok(AutoMovieGeometrySolidVector.dot(face(shifted), face(drawn)) > 0, String([factor, j, c, step, side]));
      }
  }
});

test("a tie between two forward normals leaves the pectoral flank continuous", () => {
  const { trunk, rows, joints, body, half } = createHumanTestShoulder();
  const skin = tautHumanShoulder(readHumanShoulderWall(trunk)!, rows, joints, body, half)!;
  const [a, b, c, d] = rows[8]!.slice(1, 5) as [Point, Point, Point, Point];
  // Make the centred section chords a-c and b-d parallel. Crossing
  // this tie reverses the order of two positive, interior normals.
  const left: number = c[2] - a[2];
  const right: number = d[2] - b[2];
  const shift: number = ((d[0] - b[0]) * left - (c[0] - a[0]) * right) / (left + right);
  const at = (offset: number): number => {
    const changed = rows.map((row) => row.map(([x, y, z], k): Point =>
      [x + (k === 2 ? shift : k === 3 ? shift + offset : 0), y, z]));
    return seatHumanShoulder(changed, {
      ...skin, seam: () => 20, weight: () => 1, taut: () => 65,
    }, [], joints, body, half)[8]![4]![2];
  };
  const middle: number = at(0);
  for (const delta of [-1e-6, 1e-6]) assert.ok(Math.abs(at(delta) - middle) < 1e-5);
});

test("the same physical twist keeps equal bearings continuous across a support tie", () => {
  for (const factor of [1, 2]) {
    const { trunk, rows, joints, body, half } = createHumanTestShoulder(factor);
    const skin = tautHumanShoulder(readHumanShoulderWall(trunk)!, rows, joints, body, half)!;
    const i: number = 8 * factor;
    const k: number = 3 * factor;
    const at = (phase: number, slope: number): number => {
      // Two equal 7.5 degree twists around an unchanged pair of
      // rows. Both central points have the same world bearing and
      // their axial chords lean by equal and opposite radial amounts.
      const turned = rows.map((row, j) => row.map(([, y], l): Point => {
        const turn: number = j < i ? 0 : j <= i + 1 ? 1 : 2;
        const angle: number = Math.PI * (l / factor + phase + turn) / 24;
        return [120 - half * AutoMovieGeometryMath.cos(angle), y, half * AutoMovieGeometryMath.sin(angle)];
      }));
      const drawn = seatHumanShoulder(turned, {
        ...skin, seam: () => 20, weight: () => 1, taut: ([, y]) => 65 + slope * (y - 120),
      }, [], joints, body, half);
      const z: number = drawn[i]![k]![2];
      assert.ok(z > drawn[i - 1]![k]![2] && z < drawn[i + 2]![k]![2]);
      // On a level support the two centre points must coincide in depth.
      assert.ok(Math.abs(z - drawn[i + 1]![k]![2]) < 1e-5, String([factor, phase, slope, z, drawn[i + 1]![k]]));
      return z;
    };
    const centre: number = at(0.5, 0);
    for (const delta of [-1e-7, 1e-7]) assert.ok(Math.abs(at(0.5 + delta, delta) - centre) < 1e-5);
  }
});

test("both shoulder diagonals retain their area reserve continuously across a reversal", () => {
  const { trunk, rows, joints, body, half } = createHumanTestShoulder();
  const skin = tautHumanShoulder(readHumanShoulderWall(trunk)!, rows, joints, body, half)!;
  const i: number = 8;
  const k: number = 8;
  const point: Point = rows[i]![k]!;
  const edge: Point = AutoMovieGeometrySolidVector.sub(rows[i]![k + 1]!, point);
  // At this lift the moved section edge is perpendicular to the
  // original. The two vertical edges give the same signed area ratio.
  const limit: number = AutoMovieGeometrySolidVector.dot(edge, edge) / edge[2];
  for (const fraction of [0.9 - 1e-6, 0.9 + 1e-6, 1 - 1e-6, 1 + 1e-6]) {
    const peak: Point = [point[0], point[1], point[2] + fraction * limit];
    const draw = (source: typeof rows) => seatHumanShoulder(source, {
      ...skin, seam: () => 20, weight: (p) => p === point ? 1 : 0, taut: () => peak[2],
    }, [], joints, body, half);
    const drawn = draw(rows);
    const kept: Point = drawn[i]![k]!;
    assert.ok(Math.abs(kept[2] - point[2] - Math.min(fraction, 0.9) * limit) < 1e-10);
    for (const j of [i - 1, i + 1]) for (const c of [k, k + 1]) {
      const normal = (p: Point): Point => AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(rows[j]![c]!, p), AutoMovieGeometrySolidVector.sub(rows[i]![k + 1]!, p));
      const original: Point = normal(point);
      const signed = (p: Point): number => AutoMovieGeometrySolidVector.dot(original, normal(p)) / AutoMovieGeometrySolidVector.dot(original, original);
      assert.equal(signed(peak) > 0, fraction < 1);
      assert.ok(signed(kept) >= 0.1 - 1e-12);
    }
    const wrapped = draw(rows.map((row) => [...row.slice(k + 1), ...row.slice(0, k + 1)]));
    assert.deepEqual(wrapped.map((row) => [...row.slice(-k - 1), ...row.slice(0, -k - 1)]), drawn);
  }
});

test("the inclined pectoral section rolls into its level support across the contact bearing", () => {
  // Slide each bearing parallel to the arm by its depth. The same
  // circular arm now meets successive horizontal cuts on one flank.
  // The 45 degree normal still falls at the same world bearing.
  for (const factor of [1, 2]) for (const tilt of [-1, 1]) {
    const { trunk, rows, joints, body, half } = createHumanTestShoulder(factor);
    const skin = tautHumanShoulder(readHumanShoulderWall(trunk)!, rows, joints, body, half)!;
    const inclined = rows.map((row) => row.map(([x, y, z]): Point => [x, y + tilt * z, z]));
    const support: number = 65;
    const drawn = seatHumanShoulder(inclined, {
      ...skin, seam: () => 20, ridge: () => 1, weight: () => 1, taut: () => support,
      plane: () => ({ point: [120, 0, 0], normal: [0, -1, 0] }),
    }, [], joints, body, half);
    const row = drawn[8 * factor]!;
    for (const sign of [-1, 1]) {
      // Keep the 7.5 degree sampling interval on both meshes. The
      // remaining gap must close over successive chords on the way
      // to full support, with no new steep edge beyond the contact.
      const gap = (index: number): number => support - row[(12 + sign * (6 - index)) * factor]![2];
      const before: number = gap(-1);
      const contact: number = gap(0);
      const beyond: number = gap(1);
      assert.ok(before > contact && contact > beyond && beyond >= 0, String([factor, tilt, sign, before, contact, beyond]));
      assert.ok(before - contact > contact - beyond && contact - beyond > beyond - gap(2));
      assert.equal(gap(2), 0);
    }
  }
});

test("the pectoral advance preserves the rear fold and buried and taped sections", () => {
  for (const factor of [1, 2]) {
    const { rows, seat } = shoulder(factor);
    // At the seam there is no dive. A distant wall also leaves the
    // arm alone behind it, so both must take the same original support.
    const edge = seat(() => 0, 120, undefined, incline);
    const buried = seat(() => -12, 120, undefined, incline);
    const exposed = seat(() => 20, 120, undefined, incline);
    assert.deepEqual(buried, edge);
    for (const [i, row] of exposed.entries()) {
      assert.deepEqual(row.slice(24 * factor), edge[i]!.slice(24 * factor));
      if (i >= 20 * factor) assert.deepEqual(row, rows[i]);
    }
    // At 30 degrees to the inner side the rear already meets the support.
    const rear = exposed[8 * factor]![44 * factor]!;
    assert.ok(Math.abs(-rear[2] - incline(rear)) < 1e-10);
  }
});

test("the supported arm dives on the buried side of a slanting seam on either flank", () => {
  for (const factor of [1, 2]) for (const sign of [1, -1] as const) {
    const { seat } = shoulder(factor);
    const i = 8 * factor;
    const k = (sign > 0 ? 12 : 36) * factor;
    const opposite = (sign > 0 ? 36 : 12) * factor;
    // At x = 120 the unseated pole lies on the seam. Sliding out
    // 20 mm crosses 12 mm of the 3:4 slope on just one flank.
    const seam = ([x, , z]: Point) => 0.8 * (x - 120) - 0.6 * (sign * z - 45);
    const row = seat(seam, 65)[i]!;
    const depth = sign * row[k]![2];
    assert.ok(depth > 45 && depth < 63, String(depth));
    assert.equal(-sign * row[opposite]![2], 65);
    // Moving the seam to the supported pole must restore tangency.
    const at = (offset: number) => sign * seat((p) => seam(p) + 12 + offset, 65)[i]![k]![2];
    assert.equal(at(0.1), 65);
    assert.ok(Math.abs(at(-0.1) - 65) < 0.001);
  }
});

test("a buried arm leaves the wall without a corner and keeps already deep support", () => {
  const { seat } = shoulder(1);
  const at = (wall: number) => seat(() => -12, wall)[8]![12]![2];
  // The cylinder dives 12² / (2 × 15) = 4.8 mm. The two limiting
  // depths coincide at 69.8 mm. Compare the slopes on either side.
  const left = at(69.8) - at(69.79);
  const right = at(69.81) - at(69.8);
  assert.ok(Math.abs(right - left) < 0.0001, String([left, right]));
  assert.ok(at(65) < at(69.8) && at(69.8) < 65);
  assert.equal(at(90), 65);
});

test("both diagonals touching the oblique tape stay fixed under shoulder support", () => {
  const { rows, seat } = shoulder(1);
  const point: Point = [120, 95, 0];
  const normal: Point = [0.6, -0.8, 0];
  const drawn = seat(() => -12, 65, () => ({ point, normal }));
  let crossings = 0;
  for (let i = 1; i < rows.length; ++i) for (let k = 0; k < rows[i]!.length; ++k) {
    const l = (k + 1) % rows[i]!.length;
    const corners = [[i - 1, k], [i - 1, l], [i, k], [i, l]] as const;
    const heights = corners.map(([j, c]) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(rows[j]![c]!, point), normal));
    if (Math.min(...heights) > 0 || Math.max(...heights) < 0) continue;
    ++crossings;
    for (const [j, c] of corners) assert.deepEqual(drawn[j]![c], rows[j]![c]);
  }
  assert.ok(crossings > 0);
  assert.ok(drawn[8]![12]![2] > rows[8]![12]![2]);
});
