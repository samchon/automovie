import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath as M } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanNose } from "@automovie/interface";
import { describe, test } from "vitest";

import type { IHumanNose } from "./IHumanNose";
import { drawHumanNose } from "./drawHumanNose";
import { drawHumanNostril } from "./drawHumanNostril";
import { layHumanNose } from "./layHumanNose";
import { prepareHumanNoseWall } from "./prepareHumanNoseWall";

const WIDTH: number = 36;
const LANDMARKS: Parameters<typeof layHumanNose>[0] = { sellion: [0, 1580, 128], subnasale: [0, 1530, 132], pronasale: [0, 1542, 148] };

function noseOf(stated: Partial<IAutoMovieHumanNose> = {}): IHumanNose {
  return layHumanNose(LANDMARKS, "female", { width: WIDTH, height: 50, protrusion: 20, ...stated }, () => LANDMARKS.subnasale[2]);
}

/** The rim of the opening on the underside of the nose: left, and ahead from the subnasale. */
function rim(stated: Partial<IAutoMovieHumanNose> = {}): (readonly [left: number, ahead: number])[] {
  const nose: IHumanNose = noseOf(stated);
  const [, y, z]: AutoMovieVector3Tuple = nose.place(0, 1, 0);
  const [rise, run]: [number, number] = [y - LANDMARKS.subnasale[1], z - LANDMARKS.subnasale[2]];
  const { rows } = drawHumanNostril(nose);
  return rows[1]!.map(([left, up, forward]) => [left, (up - LANDMARKS.subnasale[1]) * rise + (forward - LANDMARKS.subnasale[2]) * run]);
}

/** Distance and direction from one point of the rim to the one across from it. */
function axis(points: ReturnType<typeof rim>, from: number): readonly [length: number, angle: number] {
  const [a, b] = [points[from]!, points[from + points.length / 2]!];
  return [M.hypot(a[0] - b[0], a[1] - b[1]), M.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI];
}

describe("drawHumanNostril", () => {
  test("the tip leaves the oval tangentially and crosses shallow and deep cheeks without a step", () => {
    for (const length of [16, 20, 24]) for (const rise of [0.1, 0.4, 0.9]) {
      const high = length * rise;
      const deep = length * 0.4;
      const foot = 16;
      const broad = 8;
      // The angle of the tangent to a unit circle is the bearing
      // of the cheek less the angle at the centre of the right triangle.
      const p = 1 - high / deep;
      const q = foot / broad;
      const angle = M.atan2(q, p) - M.acos(1 / M.hypot(p, q));
      const at = deep * (1 - M.cos(angle));
      assert.ok(at > 0 && at < high);
      for (const tip of [0, 0.35, 1]) {
        const width = prepareHumanNoseWall(high, foot, 7, tip, deep, broad, length / 5);
        assert.equal(width(0), 0);
        assert.equal(width(high), foot);
        if (tip === 1) assert.ok(Math.abs(width(at) - broad * M.sin(angle)) < 1e-10);
        for (const x of [at, high]) {
          // Three-point one-sided derivatives cancel the linear error.
          const step = at * 1e-5;
          const slope = (h: number) =>
            (4 * width(x + h) - 3 * width(x) - width(x + 2 * h)) / (2 * h);
          const run = slope(step);
          assert.ok(run > 0 && Math.abs(run - slope(-step)) < 1e-6,
            JSON.stringify({ length, rise, tip, x, run, before: slope(-step) }));
          if (tip === 1) assert.ok(Math.abs(run - broad / (deep * M.tan(angle))) < 1e-6);
        }
      }
    }
  });

  test("a cheek crossing a sampled ridge station moves both sides continuously", () => {
    const frame = noseOf();
    const forward = ([, y, z]: AutoMovieVector3Tuple): number =>
      (y - 1530) * frame.out[2] - (z - 132) * frame.out[1];
    const crest = forward(drawHumanNose(frame).nose.rows[5]![0]!);
    // The sixth side step is 62% of the way through the full
    // section, including the buried fifth of the nose length.
    const high = frame.long * 0.2 * 0.62 / 0.38;
    const row = (shift: number) => drawHumanNose({
      ...frame, skin: () => crest - high + shift,
    }).nose.rows[5]!;
    const before = row(-1e-7);
    const after = row(1e-7);
    for (const i of [6, before.length - 6]) {
      assert.ok(Math.abs(before[i]![0] - after[i]![0]) < 1e-5);
      assert.equal(before[i]![0], -before[before.length - i]![0]);
    }
  });

  test("the nasal column meets the inferior pole and the wing reaches the same transverse section", () => {
    for (const [width, rise, run] of [[31, 8, 16], [36, 12, 16], [42, 15, 14]] as const) {
      const frame = layHumanNose({
        ...LANDMARKS, pronasale: [0, 1530 + rise, 132 + run],
      }, "female", { width, height: 50, protrusion: M.hypot(rise, run) }, () => 132);
      const { nose, columella, noseWing } = drawHumanNose(frame);
      const pole = nose.end!;
      const ring = columella.rows.at(-1)!;
      const bottom = ring[ring.length / 4]!;
      // Project onto the underside and its normal independently.
      const forward = ([, y, z]: AutoMovieVector3Tuple): number =>
        (y - 1530) * frame.out[2] - (z - 132) * frame.out[1];
      for (const axis of [0, 1, 2] as const)
        assert.ok(nclose(bottom[axis], pole[axis], 1e-9));
      for (const point of noseWing.rows.at(-1)!)
        assert.ok(nclose(forward(point), forward(pole), 1e-9));
      assert.ok(forward(noseWing.end!) > forward(pole));
      assert.ok(forward(columella.end!) > forward(pole));
    }
  });

  test("the alar terminal stays tangent inside the lobule in meridian order and buries the cap", () => {
    for (const [sex, width, rise, run] of [
      ["female", 31, 8, 16], ["male", 39, 13.3, 16.25], ["female", 42, 15, 14],
      // The estimated wing centre can itself lie outside the lobule.
      ["female", 35, 19, 7],
    ] as const) {
      const frame = layHumanNose({
        ...LANDMARKS, pronasale: [0, 1530 + rise, 132 + run],
      }, sex, { width, height: 50, protrusion: M.hypot(rise, run) }, () => 132);
      const { nose, noseWing } = drawHumanNose(frame);
      const radius = 0.4 * frame.long;
      const breadth = 0.455 * width / 2;
      const [, low, front] = nose.end!;
      const local = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
        x / breadth,
        1 + ((y - low) * frame.out[1] + (z - front) * frame.out[2]) / radius,
        ((y - low) * frame.out[2] - (z - front) * frame.out[1]) / radius,
      ];
      const ring = noseWing.rows.at(-1)!.map(local);
      const [cx, cy, ahead] = local(noseWing.end!);
      const q = ring[0]![0] - cx;
      assert.ok(q > 0 && nclose(M.hypot(cx, cy) + q, 1, 1e-10));
      assert.ok(ahead > 0 && cx * cx + cy * cy + ahead * ahead < 1);
      assert.ok(nclose(ring[ring.length / 2]![0] * breadth, 0.08 * width / 2, 1e-10));
      for (const [i, [x, y, z]] of ring.entries()) {
        const angle = 2 * Math.PI * i / ring.length;
        assert.ok(Math.abs(z) < 1e-10 && x * x + y * y <= 1 + 1e-10);
        assert.ok(nclose(x, cx + q * M.cos(angle), 1e-10));
        assert.ok(nclose(y, cy + q * M.sin(angle), 1e-10));
      }
    }
  });

  test("the nasal support meets an inclined cheek along the actual axis", () => {
    for (const slope of [-1.8, 0, 1.8]) {
      const front = (x: number, y: number): number => 132 - x / 3 + slope * (y - 1530);
      const nose = layHumanNose(LANDMARKS, "female", { width: WIDTH, height: 50, protrusion: 20 }, front);
      for (const out of [-4, 0, 5]) {
        const [x, y, z] = nose.place(9, nose.skin(9, out), out);
        // A linear cheek and the observation ray meet in one point.
        assert.ok(Math.abs(z - front(x, y)) < 1e-9, `${slope} at ${out}: ${z - front(x, y)} mm`);
      }
    }
  });

  test("reports a measured axis crossing a wall without shortening or turning it", () => {
    // At 45 degrees even the endpoints alone span 14 / sqrt(2) mm.
    // The 36 mm nose has under 9 mm between septum and ala. A vertical
    // 12 mm axis instead exceeds the available depth before the tip.
    for (const [length, angle, breadth, fits] of [
      [9, 0, 6, true], [14, 45, 5, false], [14, -45, undefined, false], [12, 0, 5, false],
    ] as const) {
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const { nostril } = layHumanNose(LANDMARKS, "female", {
        width: WIDTH, height: 50, protrusion: 20, nostrilAngle: angle, nostrilLength: length,
        ...(breadth !== undefined && { nostrilBreadth: breadth }),
      }, () => 132, notes);
      assert.deepEqual(notes.map(({ node, contract }) => [node, contract]), fits ? [] :
        [["nostril", "the rotated nostril fits between the septum, wing, sill and tip"]]);
      assert.equal(nostril.length, length);
      if (breadth !== undefined) assert.equal(nostril.breadth, breadth);
      assert.ok(nclose(nostril.turned * 180 / Math.PI, angle, 1e-9));
    }
  });
  test("opens the nostril by the length, the breadth and the angle the person states, before the upper lip", () => {
    for (const [nostrilLength, nostrilBreadth, nostrilAngle] of [[9, 6, 0], [14, 5, 45], [7, 7, -10]] as const) {
      const points: ReturnType<typeof rim> = rim({ nostrilLength, nostrilBreadth, nostrilAngle });
      const [length, angle] = axis(points, 0);
      assert.ok(Math.abs(length - nostrilLength) < 1e-6, `${length}`);
      assert.ok(Math.abs(angle - nostrilAngle) < 1e-6, `${angle}`);
      assert.ok(Math.abs(axis(points, points.length / 4)[0] - nostrilBreadth) < 1e-6);
      assert.ok(points.every(([, ahead]) => ahead > 0), "the opening runs down the lip");
    }
  });

  test("leaves the columella and the wing their published thickness", () => {
    const aside: number[] = rim().map(([left]) => left);
    // 6.92 mm between both nostrils and 4.74 mm of wing on a nose 32.6 mm wide.
    assert.ok(Math.min(...aside) >= 6.92 / 32.6 * WIDTH / 2, `${Math.min(...aside)}`);
    assert.ok(WIDTH / 2 - Math.max(...aside) >= 4.74 / 32.6 * WIDTH, `${Math.max(...aside)}`);
  });

  test("centres the rotated contour between the columella and wing with room for the sill and tip", () => {
    for (const nostrilAngle of [-90, -65, -33, 0, 33, 65, 90]) {
      const nose = noseOf({ nostrilAngle });
      const points = rim({ nostrilAngle });
      const aside = points.map(([left]) => left);
      const forward = points.map(([, ahead]) => ahead);
      const medial = Math.min(...aside) - 0.212 * WIDTH / 2;
      const lateral = WIDTH * (0.5 - 0.145) - Math.max(...aside);
      assert.ok(nclose(medial, lateral, 1e-9));
      assert.ok(medial >= -1e-9 && lateral >= -1e-9);
      assert.ok(Math.min(...forward) >= 0.05 * nose.long - 1e-9);
      assert.ok(Math.max(...forward) <= 0.535 * nose.long + 1e-9);
    }
  });

  test("fits only the missing diameter when the stated one uses more room", () => {
    const nostrilLength = 11.8;
    const nostrilAngle = 45;
    const points = rim({ nostrilLength, nostrilAngle });
    const [length, angle] = axis(points, 0);
    assert.ok(nclose(length, nostrilLength, 1e-9));
    assert.ok(nclose(angle, nostrilAngle, 1e-9));
    const [breadth] = axis(points, points.length / 4);
    assert.ok(breadth > 0 && breadth < noseOf({ nostrilAngle }).nostril.breadth);
    const left = points.map(([x]) => x);
    assert.ok(nclose(Math.max(...left) - Math.min(...left), WIDTH * (0.5 - 0.145 - 0.212 / 2), 1e-3));
  });

  test("keeps a positive transverse diameter on an axis flush with both lateral walls", () => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    // The major axis fills exactly the lateral room at 45 degrees.
    // The sampled drop still has room to grow between its two endpoints.
    const room = WIDTH * (0.5 - 0.145) - WIDTH * 0.212 / 2;
    const nostrilLength = room / M.sin(Math.PI / 4);
    const nose = layHumanNose(LANDMARKS, "female", {
      width: WIDTH, height: 50, protrusion: 20, nostrilLength, nostrilAngle: 45,
    }, () => 132, notes);
    assert.deepEqual(notes, []);
    assert.equal(nose.nostril.length, nostrilLength);
    assert.ok(nose.nostril.breadth > 0 && nose.nostril.breadth < 1);
  });

  test("takes shares of the nose's width for a person who states nothing", () => {
    const [own, large] = [rim({ width: 28 }), rim({ width: 1.2 * 28 })];
    for (const from of [0, own.length / 4]) {
      const [[length, angle], [longer, same]] = [axis(own, from), axis(large, from)];
      assert.ok(Math.abs(longer - 1.2 * length) < 1e-6, `${length} and ${longer}`);
      assert.ok(Math.abs(same - angle) < 1e-6, `${angle} and ${same}`);
    }
  });

  test("takes both diameters from the same population as the width before the tip limits them", () => {
    const sites: typeof LANDMARKS = { ...LANDMARKS, pronasale: [0, 1548, 156] };
    for (const [sex, width, length, breadth] of [["female", 37.2, 10.8, 6], ["male", 40.7, 12.05, 6.6]] as const) {
      const { nostril } = layHumanNose(sites, sex, { width, height: 50, protrusion: 30 }, () => sites.subnasale[2]);
      assert.ok(Math.abs(nostril.length - length) < 1e-9);
      assert.ok(Math.abs(nostril.breadth - breadth) < 1e-9);
    }
  });

  test("keeps the wall before the nostril on a broad and flat nose", () => {
    for (const width of [36, 44, 50]) {
      const nose: IHumanNose = noseOf({ width });
      const front: number = Math.max(...rim({ width }).map(([, ahead]) => ahead));
      // The columella turns up into the tip at 0.62 of the way to it, and what stands before the opening is wall.
      assert.ok(front < 0.54 * nose.long, `${width} mm wide: ${front} of ${nose.long}`);
    }
  });
});

test.each([-45, 45])("the turned drop at %i degrees clears the lip at its rearmost point", (nostrilAngle) => {
  let reads: number = 0;
  const nose = layHumanNose({
    sellion: [0, 45, 0], subnasale: [0, 0, 0], pronasale: [0, 9, 12],
  }, "female", { width: 36, height: 45, protrusion: 15, nostrilLength: 8, nostrilBreadth: 8, nostrilAngle },
  () => { ++reads; return 0; });
  const { rows } = drawHumanNostril(nose);
  assert.deepEqual(rows.map((row) => row.length), [40, 40, 40, 40, 40]);
  const ahead = ([, y, z]: AutoMovieVector3Tuple): number => y * nose.out[2] - z * nose.out[1];
  const rim = rows[1]!.map(ahead);
  const rear: number = Math.min(...rim);
  // At 225 degrees (135 for the reflected turn) the transverse semiaxis
  // gains 0.28 / sqrt(2) of its length compared with the circular opening.
  const reach: number = 4 * (1 + 0.28 / (2 * Math.SQRT2));
  assert.ok(nclose(nose.nostril.ahead - rim[nostrilAngle > 0 ? 25 : 15]!, reach, 1e-9));
  assert.ok(nclose(rear, nose.nostril.rear, 1e-9));
  assert.ok(nclose(rear, 0.05 * nose.long, 1e-9));
  for (const point of rows[1]!) {
    const out: number = point[1] * nose.out[1] + point[2] * nose.out[2];
    assert.ok(nclose(out, nose.nostril.tilt * (ahead(point) - rear), 1e-9));
  }
  assert.equal(reads, 0);
});
