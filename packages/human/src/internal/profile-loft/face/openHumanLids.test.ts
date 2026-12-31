import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanEye } from "@automovie/interface";
import { describe, test } from "vitest";

import { humanEyeGlobeDerive } from "../../head/eye-globe/humanEyeGlobeDerive";
import { resolveHumanEyeGlobe } from "../../head/eye-globe/resolveHumanEyeGlobe";
import { reflectHumanPoint } from "../reflectHumanPoint";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import { drawHumanEyePocket } from "./drawHumanEyePocket";
import { drawHumanLids } from "./drawHumanLids";
import { openHumanLids } from "./openHumanLids";
import { prepareHumanLidCurves } from "./prepareHumanLidCurves";

const LENGTH: number = 30;
const FLAT: Pick<IHumanHead, "front" | "steep"> = { front: () => 92, steep: () => 1 };

function open(eye: Partial<IAutoMovieHumanEye> = {}, sex: "female" | "male" = "female"): IHumanLidOpening {
  const own: IAutoMovieHumanEye = { palpebralFissureLength: LENGTH, palpebralFissureHeight: 11, ...eye };
  return openHumanLids([31, 1600, 80], sex, {
    face: { intercanthalWidth: 32, eyePair: { left: own, right: own } },
  });
}

test.each([16, 32])("the lid overlap bound retains the full margin across %i rows", (n) => {
  for (const eye of [
    { canthalTilt: -12, creaseDepth: 0 },
    { canthalTilt: 4, palpebralFissureHeight: 16, creaseHeight: 1 },
    { canthalTilt: 9, creaseDepth: 1, creaseHeight: 18 },
  ]) {
    const { beside, lap } = open(eye);
    assert.ok(beside.outside);
    let skipped = 0;
    let hits = 0;
    for (let j = 0; j < n; ++j) for (let k = 0; k < n; ++k) {
      const x = LENGTH * (4 * j / n - 2);
      const y = LENGTH * (4 * k / n - 2);
      const outside = beside.outside(x, y, lap);
      if (outside) ++skipped;
      if (beside(x, y) < lap) {
        ++hits;
        assert.ok(!outside, `lost a lid point at ${x}, ${y}`);
      }
    }
    assert.ok(hits > 0 && skipped > n * n / 2);
  }
});

/** Forward place of the skin over the middle of the eye at each of its heights over the margin, on a flat face 12 mm before the eye. */
function skin(eye: Partial<IAutoMovieHumanEye>, plain: boolean): readonly (readonly [over: number, ahead: number])[] {
  const opening = open(eye);
  // Compare the same locations on the same support, removing just the fold. A lid
  // without any crease has its points elsewhere, so a millionth of a millimetre stays.
  const { rows } = drawHumanLids(FLAT, plain
    ? { ...opening, crease: { ...opening.crease, depth: 1e-6 } }
    : opening);
  // The section through the pupil is the middle one of the upper lid, which is the second half of the ring.
  const row: readonly AutoMovieVector3Tuple[] = rows[3 * rows.length / 4]!;
  return row.slice(2, 14).map(([, up, forward]) => [up - row[2]![1], forward]);
}

/** How far the skin goes back at the height nearest to one over the margin, against a lid without a crease of the same height. */
function dent(eye: Partial<IAutoMovieHumanEye>): (over: number) => number {
  const [creased, plain] = [skin(eye, false), skin(eye, true)];
  return (over) => {
    // Compare the two polylines at the same physical height above the measured edge.
    const at = (row: typeof plain): number => {
      const i = row.findIndex(([height]) => height >= over);
      if (i < 0) return row.at(-1)![1];
      if (i === 0) return row[0]![1];
      const [a, x] = row[i - 1]!;
      const [b, y] = row[i]!;
      return x + (y - x) * (over - a) / (b - a);
    };
    return at(plain) - at(creased);
  };
}

describe("openHumanLids", () => {
  test("an axial change at fixed fissure length belongs to the stated eye alone", () => {
    const own = { palpebralFissureLength: LENGTH, palpebralFissureHeight: 11, canthalTilt: 0 };
    const pair = (left: number, right: number) => {
      const face = {
        intercanthalWidth: 32, eyePair: { left: own, right: own },
        eyeGlobe: { left: { diameter: 24, axialLength: left }, right: { diameter: 24, axialLength: right } },
      };
      return (["left", "right"] as const).map((side) => {
        const lid = openHumanLids([31, 1600, 80], "female", { face }, side);
        const a = lid.margin(0, "upper");
        const b = lid.margin(1, "upper");
        assert.ok(Math.abs(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) - LENGTH) < 1e-3);
        assert.equal(lid.radius, 12);
        return { a, b, lids: drawHumanLids(FLAT, lid), pocket: drawHumanEyePocket(lid) };
      });
    };
    const original = pair(24, 24);
    const changed = pair(24, 26);
    assert.deepEqual(changed[0], original[0]);
    assert.notEqual(changed[1]!.a[2], original[1]!.a[2]);
    assert.notEqual(changed[1]!.b[0], original[1]!.b[0]);
    assert.notDeepEqual(changed[1]!.lids, original[1]!.lids);
    assert.notDeepEqual(changed[1]!.pocket, original[1]!.pocket);
    assert.deepEqual(pair(26, 24), [changed[1], changed[0]]);
    assert.deepEqual(pair(24, 24), original);
  });

  test.each([16, 32])("draws %i lid pairs without evaluating a fold on the lower lid or an uncreased eye", (count) => {
    const plain = open({ creaseDepth: 0, canthalTilt: -8 });
    const folded = open({ creaseDepth: 1.5, creaseHeight: 5, canthalTilt: 11 });
    const expected = [drawHumanLids(FLAT, plain), drawHumanLids(FLAT, folded)];
    // Drawing the same pair in isolation is the control. Only the
    // angular grid is independent of each eye's measured opening.
    const half = expected[0]!.rows.length / 2;
    function draw(paired: boolean) {
      const work = { plain: 0, lower: 0, upper: 0, angles: 0 };
      let calls = 0;
      const math = {
        cos(angle: number) {
          ++work.angles;
          return AutoMovieGeometryMath.cos(angle);
        },
        exp(power: number) {
          ++calls;
          return AutoMovieGeometryMath.exp(power);
        },
      };
      for (let i = 0; i < count; ++i) {
        const shared = paired ? prepareHumanLidCurves(true, math) : undefined;
        for (const own of i % 2 ? [plain, folded] : [folded, plain]) {
          let lower: number | undefined;
          calls = 0;
          const result = drawHumanLids(FLAT, {
            ...own,
            margin: (at, lid) => {
              if (lid === "upper" && at > 0 && at < 1 && lower === undefined) lower = calls;
              return own.margin(at, lid);
            },
          }, shared ?? prepareHumanLidCurves(false, math));
          assert.deepEqual(result, expected[Number(own === folded)]);
          if (own === plain) work.plain += calls;
          else {
            assert.ok(lower !== undefined);
            work.lower += lower;
            work.upper += calls - lower;
          }
        }
      }
      assert.ok(work.plain === 0 && work.lower === 0 &&
        work.upper > 0 && work.upper <= 11 * half * count, JSON.stringify(work));
      return work.angles;
    }
    const independent = draw(false);
    const shared = draw(true);
    assert.ok(independent <= count * 2 * half && shared <= count * half);
    assert.ok(independent > count * half && shared > 0);
  });

  test("one horizontal fissure changes its own projected span without moving the opposite eye", () => {
    const eye = (length: number) => ({ palpebralFissureLength: length, palpebralFissureHeight: 11, canthalTilt: 0 });
    const pair = (left: number, right: number) => {
      const face = { intercanthalWidth: 32, eyePair: { left: eye(left), right: eye(right) } };
      return (["left", "right"] as const).map((side) => {
        // Both eyes are built in the left frame before reflection.
        const lid = openHumanLids([31, 1600, 80], "female", { face }, side);
        const a = lid.margin(0, "upper");
        const b = lid.margin(1, "upper");
        const span = b[0] - a[0];
        const chord = Math.hypot(span, b[1] - a[1], b[2] - a[2]);
        assert.equal(a[0], -15);
        assert.equal(a[1], b[1]);
        assert.ok(chord > span);
        assert.ok(Math.abs(span - 2 * lid.half[0]) < 1e-12);
        assert.ok(Math.abs(chord - face.eyePair[side].palpebralFissureLength) < 1e-3);
        return { a, b, span, lids: drawHumanLids(FLAT, lid), pocket: drawHumanEyePocket(lid) };
      });
    };
    const base = pair(30, 30);
    const one = pair(30, 28);
    assert.deepEqual(base[0], base[1]);
    assert.deepEqual(one[0], base[0]);
    assert.notEqual(one[1]!.span, base[1]!.span);
    assert.notDeepEqual(one[1]!.lids, base[1]!.lids);
    assert.notDeepEqual(one[1]!.pocket, base[1]!.pocket);
    assert.deepEqual(pair(28, 30), [one[1], one[0]]);
    const balanced = pair(32, 28);
    assert.deepEqual(balanced[1], one[1]);
    assert.notEqual(balanced[0]!.span, base[0]!.span);
    assert.deepEqual(pair(30, 30), base);
  });

  test("the omitted crease draws the calibrated pupil section independently of an explicit shallow or absent fold", () => {
    const section = skin({}, false);
    assert.deepEqual(section, skin({ creaseDepth: 0.052 * LENGTH }, false));
    const shallow = skin({ creaseDepth: 0.0035 * LENGTH }, false);
    const absent = skin({ creaseDepth: 0 }, false);
    assert.notDeepEqual(section, shallow);
    assert.notDeepEqual(section, absent);
    assert.notDeepEqual(shallow, absent);
    assert.deepEqual(skin({}, false), section);
  });

  test.each([16, 32])("skips dormant crease height across %i openings and reads each active height once", (count) => {
    let reads = 0;
    let depth = 0;
    let height = 11;
    const own: IAutoMovieHumanEye = {
      palpebralFissureLength: LENGTH, palpebralFissureHeight: 11,
      get creaseDepth() { return depth; },
      get creaseHeight() { ++reads; return height; },
    };
    const measure = () => openHumanLids([31, 1600, 80], "female", {
      face: { intercanthalWidth: 32, eyePair: { left: own, right: own } },
    }, "right");
    const plain = drawHumanLids(FLAT, open({ creaseDepth: 0 }));
    for (let i = 0; i < count; ++i) {
      const lid = measure();
      assert.deepEqual(lid.crease, { height: 0, depth: 0 });
      if (i === 0 || i === count - 1) assert.deepEqual(drawHumanLids(FLAT, lid), plain);
    }
    const dormant = reads;
    depth = 1.5;
    for (const active of [11, 3.2, 11]) {
      height = active;
      const lid = measure();
      assert.deepEqual(lid.crease, { height, depth });
      const drawn = drawHumanLids(FLAT, lid);
      assert.notDeepEqual(drawn, plain);
      assert.deepEqual(drawn, drawHumanLids(FLAT, open({ creaseDepth: depth, creaseHeight: height })));
    }
    depth = 0;
    assert.deepEqual(drawHumanLids(FLAT, measure()), plain);
    assert.deepEqual([dormant, reads - dormant], [0, 3]);
  });

  test("both caruncle limits leave continuous wall sections between the sampled margins", () => {
    // At the first limit the turn exhausts its breadth before the
    // corneal dome. At the second the globe already reaches the corner.
    for (const [low, high, width] of [[24, 25, true], [32, 50, false]] as const) {
      const at = (input: number) => {
        const length = width ? input : 18;
        const eye = {
          palpebralFissureLength: length,
          palpebralFissureHeight: width ? 9 : 6,
          canthalTilt: width ? 0 : input,
        };
        // The back edge of the second corner lies 7.4 mm beside the pupil, where the globe reaches it at some tilt.
        return openHumanLids([width ? 16 + length / 2 : 25.2 + 0.0385 * length, 1600, 80], "male", {
          face: { intercanthalWidth: 32, eyePair: { left: eye, right: eye } },
        });
      };
      // Locate each switch independently by testing the corresponding
      // point on the back margin against the ellipsoid of the cutter.
      // The wall ends 0.06 of the globe's radius inside the cutter, so it
      // has room before the cornea only where it met the cutter that much
      // farther out than the cornea's edge.
      const beyond = (input: number): boolean => {
        const lid = at(input);
        const [x, y, z] = lid.inner(0, "upper");
        const r = lid.radius + 0.2;
        const a = lid.axial + 0.2;
        const depth = 0.035 * (width ? input : 18);
        return AutoMovieGeometryMath.hypot(
          (width ? resolveHumanEyeGlobe().cornealRadius + 0.2 + 0.06 * lid.radius : x) / r, y / r, (z - depth) / a,
        ) > 1;
      };
      assert.ok(beyond(low) && !beyond(high), JSON.stringify({ width, low, high }));
      const limit = AutoMovieGeometryMath.bracketedBisection(beyond, low, high, 1e-10);
      const section = (input: number) => {
        const lid = at(input);
        const sketch = drawHumanLids(FLAT, lid);
        const half = sketch.rows.length / 2;
        const charts: number[] = [];
        // Include the periodic arc through the corner itself and the
        // intermediate sections on each side of the two closest rows.
        for (let i = -2; i <= 1; i += 0.5)
          for (let j = 0; j < 64; ++j) charts.push(half + i, j / 64);
        return AutoMovieGeometryLoftAssembly.sample(sketch, Float64Array.from(charts));
      };
      const step = 1e-6;
      assert.ok(beyond(limit - step) && !beyond(limit + step));
      const a = section(limit - step);
      const b = section(limit + step);
      // A micrometre is below one hundredth of the finest lid cell.
      for (let i = 0; i < a.length; ++i)
        assert.ok(Math.abs(a[i]! - b[i]!) < 1e-3, JSON.stringify({ width, limit, i, before: a[i], after: b[i] }));
    }
  });

  test("the caruncle wall stays inside the actual pocket behind a wide pupil spacing on both sides", () => {
    // At 69 mm between pupils the first wall reaches the globe near
    // the equator. A second axial step used to leave it again.
    const eye = { palpebralFissureLength: 31, palpebralFissureHeight: 10, canthalTilt: 0 };
    const mirror = AutoMovieGeometryLoftAssembly.reflection({ point: [0, 0, 0], normal: [1, 0, 0] });
    for (const side of ["left", "right"] as const) {
      const lid = openHumanLids([34.5, 1600, 80], "male", {
        face: { intercanthalWidth: 32, eyePair: { left: eye, right: eye } },
      }, side);
      const pocket = drawHumanEyePocket(lid);
      const distance = AutoMovieGeometryLoftAssembly.prepareDistance({
        type: "part", name: "globe", sketch: pocket, ...(side === "right" && { places: [mirror] }),
      });
      const signed = (point: AutoMovieVector3Tuple) =>
        distance(side === "right" ? reflectHumanPoint(point) : point);
      const { rows } = drawHumanLids(FLAT, lid);
      for (const row of [rows[rows.length / 2 - 1]!, rows[rows.length / 2]!]) {
        // Front and back edges of the visible margin stay exposed.
        assert.ok(signed(row[2]!) > 0 && signed(row[0]!) > 0);
        const [inside, deep, near] = row.slice(-3);
        assert.ok(signed(inside!) < 0 && signed(deep!) < 0);
        for (const axis of [0, 1, 2] as const)
          assert.ok(Math.abs(deep![axis] - (6 * near![axis] + 7 * inside![axis]) / 13) < 1e-9);
      }
    }
  });

  test("the caruncle turns both walls into the pocket without crossing at the medial corner", () => {
    for (const [centre, intercanthalWidth, length, height, canthalTilt] of [
      [32.5, 34, 31, 10, 4], [31, 32, 30, 11, -5], [32, 33, 30, 9, 8],
    ] as const) {
      const eye = { palpebralFissureLength: length, palpebralFissureHeight: height, canthalTilt };
      const lid = openHumanLids([centre, 1600, 80], "male", {
        face: { intercanthalWidth, eyePair: { left: eye, right: eye } },
      });
      const { rows } = drawHumanLids(FLAT, lid);
      const half = rows.length / 2;
      const pocket = drawHumanEyePocket(lid);
      // Read the actual medial equator and posterior pole of the cut.
      const radius = centre - Math.min(...pocket.rows.flatMap((row) => row.map(([x]) => x)));
      const axial = 80 - pocket.start![2];
      const radial = ([x, y, z]: AutoMovieVector3Tuple) =>
        AutoMovieGeometryMath.hypot((x - centre) / radius, (y - 1600) / radius, (z - 80) / axial);
      for (const row of [rows[half - 1]!, rows[half]!]) {
        assert.ok(radial(row[0]!) > 1);
        assert.ok(radial(row.at(-2)!) < 1);
        assert.ok(row.at(-1)![0] > row[0]![0]);
        assert.ok(lid.cornea(radius, row.at(-1)![0] - centre, 0) === -Infinity);
      }
      // The old last wall ran past the opposite margin in these
      // sections. Read each depth, including the return to the globe.
      for (let i = 0; i < 6; ++i) {
        const lower = rows[half - 1 - i]!;
        const upper = rows[half + i]!;
        for (const j of [-1, -2]) {
          const top = upper.at(j)!;
          const bottom = lower.at(j)!;
          assert.ok(top[1] > bottom[1], JSON.stringify({ i, j, canthalTilt, top, bottom }));
          assert.ok(top[0] < rows[half + i + 1]!.at(j)![0]);
          assert.ok(bottom[0] < rows[half - 2 - i]!.at(j)![0]);
        }
      }
    }
  });

  test("the lower pupil section clears the pocket and returns to the cheek before the lap", () => {
    const lid = open({ palpebralFissureLength: 31, palpebralFissureHeight: 10, canthalTilt: 4 });
    for (const depth of [10, 12]) {
      const { rows } = drawHumanLids({ front: () => 80 + depth, steep: () => 1 }, lid);
      const lower = rows.find((row) => Math.abs(row[2]![0] - 31) < 1e-9 && row[2]![1] < 1600)!;
      const radius = lid.radius + 0.2;
      let previous = Infinity;
      let shared = false;
      for (const [x, y, z] of lower.slice(3, 14)) {
        const distance = lid.beside(x - 31, y - 1600);
        if (distance > lid.lap) break;
        assert.ok(Math.abs(x - 31) < 1e-9 && z <= previous);
        previous = z;
        const ratio = (y - 1600) / radius;
        if (Math.abs(ratio) < 1) {
          const sclera = (lid.axial + 0.2) * Math.sqrt(1 - ratio * ratio);
          assert.ok(z - 80 >= Math.max(sclera, lid.cornea(radius, 0, y - 1600)) - 1e-9);
        }
        if (distance >= lid.under) {
          assert.equal(z, 80 + depth);
          shared = true;
        }
      }
      assert.ok(shared);
    }
  });

  test("names an eye whose pupil touches or lies beyond a canthus", () => {
    const eye = { palpebralFissureLength: 30, palpebralFissureHeight: 10 };
    for (const [centre, side, node] of [
      [16, "left", "lids"], [15, "right", "lids.right"], [47, "right", "lids.right"],
      [31, "left", undefined],
    ] as const) {
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const lid = openHumanLids([centre, 1600, 80], "female", {
        face: { intercanthalWidth: 32, eyePair: { left: eye, right: eye } },
      }, side, notes);
      assert.deepEqual(notes.map(({ node, contract }) => [node, contract]),
        node ? [[node, "the pupil lies strictly between the canthi"]] : []);
      assert.ok(Math.abs(lid.margin(0, "upper")[0] + centre - 16) < 1e-9);
    }
  });

  test.each(["female", "male"] as const)("the %s lower lid dips on the temporal side of the pupil", (sex) => {
    for (const tilt of [undefined, 0]) {
      const lid = open(tilt === undefined ? {} : { canthalTilt: tilt }, sex);
      const low = Array.from({ length: 1001 }, (_, i) => lid.margin(i / 1000, "lower"))
        .reduce((a, b) => a[1] < b[1] ? a : b);
      const drawn = drawHumanLids(FLAT, lid).rows.map((row) => row[2]!)
        .reduce((a, b) => a[1] < b[1] ? a : b);
      // Garcia et al., controls in primary gaze. Measure the actual edge as
      // well as the curve. The loft samples the extremum less densely.
      assert.ok(Math.abs(low[0] - 2.1) <= 1.04, `lower margin at ${low[0]} mm`);
      assert.ok(drawn[0] > lid.eye[0], `lower loft at ${drawn[0] - lid.eye[0]} mm`);
      const p = -lid.margin(0, "upper")[0] / (2 * lid.half[0]);
      assert.ok(Math.abs(lid.margin(p, "upper")[1] - lid.margin(p, "lower")[1] - 11) < 1e-9);
    }
  });

  test("measures the open fissure on the pupil vertical independently of the canthi", () => {
    for (const [centre, intercanthalWidth, length, height, canthalTilt] of [
      [29, 35, 29, 9, -5], [33, 31, 31, 12, 8], [32, 33, 28, 10, 0],
    ] as const) {
      const eye = { palpebralFissureLength: length, palpebralFissureHeight: height, canthalTilt };
      const opening = openHumanLids([centre, 1600, 80], "female", {
        face: { intercanthalWidth, eyePair: { left: eye, right: eye } },
      });
      const { margin } = opening;
      const inner = margin(0, "upper")[0];
      const outer = margin(1, "upper")[0];
      const pupil = -inner / (outer - inner);
      assert.ok(pupil > 0 && pupil < 1);
      const upper = margin(pupil, "upper");
      const lower = margin(pupil, "lower");
      assert.ok(Math.abs(upper[0]) < 1e-9 && Math.abs(lower[0]) < 1e-9);
      assert.ok(Math.abs(upper[1] - lower[1] - height) < 1e-9);
      for (const end of [0, 1]) assert.deepEqual(margin(end, "upper"), margin(end, "lower"));
      const stations: { upper: number[]; lower: number[] } = { upper: [], lower: [] };
      const { rows, detail } = drawHumanLids(FLAT, {
        ...opening,
        margin: (share, lid) => {
          const point = margin(share, lid);
          if (share > 0 && share < 1) stations[lid].push(point[0]);
          return point;
        },
      });
      assert.deepEqual(stations.upper, stations.lower.reverse());
      const from = margin(0, "upper");
      const to = margin(1, "upper");
      const chord = AutoMovieGeometryMath.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
      assert.ok(Math.abs(detail - 0.35 * chord / 31.7) < 1e-12);
      assert.equal(stations.upper.filter((x) => Math.abs(x) < 1e-9).length, 1);
      assert.ok(stations.upper.every((x, i) => !i || x > stations.upper[i - 1]!));
      // The third point is the front of the rounded margin. Read the
      // actual loft in millimetres, allowing for the 1600 mm translation.
      const edge = rows.map((row) => row[2]!).filter(([x]) => Math.abs(x - centre) < 1e-9);
      assert.equal(edge.length, 2);
      assert.ok(Math.abs(edge[1]![1] - edge[0]![1] - height) < 1e-9);
    }
  });

  test("the lid breadth stays continuous when the vertical meets a tilted chord's normal distance", () => {
    const eye = open({ canthalTilt: 12, creaseHeight: 11 });
    for (const [lid, index, sign] of [["upper", 6, 1], ["lower", 17, -1]] as const) {
      const start = (1 - AutoMovieGeometryMath.cos(index * Math.PI / 24)) / 2;
      const end = (1 - AutoMovieGeometryMath.cos((index + 1) * Math.PI / 24)) / 2;
      const [x0, y0] = eye.margin(start, lid);
      const [x1, y1] = eye.margin(end, lid);
      const [x, y] = eye.margin((start + end) / 2, lid);
      const slope = (y1 - y0) / (x1 - x0);
      const norm = AutoMovieGeometryMath.hypot(1, slope);
      const height = (y - (y0 + y1) / 2) / (norm - 1);
      assert.ok(height * sign > 0 && Math.abs(height * slope) / norm < (x1 - x0) / 2);
      const near = eye.beside(x, y + height - sign * 1e-8);
      const far = eye.beside(x, y + height + sign * 1e-8);
      assert.ok(near > 0 && far > near && far - near < 1e-8, JSON.stringify({ lid, height, near, far }));
    }
  });

  test("the projected margins enclose the same opening as the tilted three-dimensional edges", () => {
    const opening = open({ canthalTilt: 12 });
    // A horizontal ray continuing past a corner meets that corner first.
    // A vertical ray through either extremum of a level eye meets it first.
    const level = open({ canthalTilt: 0 });
    const pupil = -level.margin(0, "upper")[0] / (2 * level.half[0]);
    // Locate the lower extremum independently of the arch formula.
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 60; ++i) {
      const l = (2 * lo + hi) / 3;
      const r = (lo + 2 * hi) / 3;
      if (level.margin(l, "lower")[1] < level.margin(r, "lower")[1]) hi = r;
      else lo = l;
    }
    for (const sign of [-1, 1]) {
      const [x, y] = opening.margin(sign < 0 ? 0 : 1, "upper");
      const [a, b] = sign < 0 ? level.margin((lo + hi) / 2, "lower") : level.margin(pupil, "upper");
      for (const distance of [0.25, 2, 5]) {
        assert.ok(Math.abs(opening.beside(x + sign * distance, y) * opening.breadth(sign, 0) - distance) < 1e-9);
        assert.ok(Math.abs(level.beside(a, b + sign * distance) * level.breadth(0, sign) - distance) < 1e-9);
      }
    }
    const least = Math.min(opening.breadth(-1, 0), opening.breadth(1, 0), opening.breadth(0, -1), opening.breadth(0, 1));
    // A normal through the midpoint of an oblique chord has its foot
    // strictly between the two vertices. A nearest-station lookup cannot
    // recover the known 2 mm distance. Choose the steep side of each lid.
    for (const lid of ["upper", "lower"] as const) {
      const sign = lid === "upper" ? 1 : -1;
      const [x, y] = opening.margin(0.5 - sign * Math.SQRT1_2 / 2, lid);
      const [end, high] = opening.margin(0.5 - sign * AutoMovieGeometryMath.cos(5 * Math.PI / 24) / 2, lid);
      const dx = y - high;
      const dy = end - x;
      const norm = AutoMovieGeometryMath.hypot(dx, dy);
      const left = (x + end) / 2 - 2 * dx / norm;
      const up = (y + high) / 2 - 2 * dy / norm;
      const distance = opening.beside(left, up) * opening.breadth(-dx, -dy);
      assert.ok(Math.abs(distance - 2) < 1e-9, `${lid} normal: ${distance} mm`);
    }
    for (const share of [0, 0.2, 0.5, 0.9, 1]) {
      const [left, high] = opening.margin(share, "upper");
      const [, low] = opening.margin(share, "lower");
      assert.equal(opening.beside(left, (high + low) / 2), 0);
      for (const y of [high + 2, low - 2]) {
        const offset = opening.beside(left, y);
        assert.ok(offset > 0 && offset * least <= 2 + 1e-9);
        // Both walls leave the tilted chord in opposite directions.
        // Moving farther along the same vertical must leave the aperture.
        assert.ok(opening.beside(left, y + (y > high ? 2 : -2)) > offset);
      }
    }
  });

  test("the skin sinks all the way to the analytic margin between stations", () => {
    const opening = open({ canthalTilt: -7 });
    for (const lid of ["upper", "lower"] as const)
      for (let i = 1; i < 100; ++i) {
        const [x, y] = opening.margin(i / 100, lid);
        assert.ok(opening.beside(x, y) < 1e-12);
        const outside = y + (lid === "upper" ? 1 : -1) * 0.001;
        assert.ok(opening.beside(x, outside) < 0.001 / opening.breadth(-1, 0));
      }
  });

  test("tilts the line between the corners by the person's own angle about its middle", () => {
    const own: IHumanLidOpening = open();
    for (const [tilt, opening] of [0, -5, 15].map((angle): [number, IHumanLidOpening] => [angle, open({ canthalTilt: angle })])) {
      const [inner, outer] = [opening.margin(0, "upper"), opening.margin(1, "upper")];
      assert.ok(Math.abs(outer[1] - inner[1] - (outer[0] - inner[0]) * AutoMovieGeometryMath.tan(tilt * Math.PI / 180)) < 1e-9, `${tilt}`);
      assert.ok(Math.abs(inner[1] + outer[1] - 2 * own.middle[1]) < 1e-9, `${tilt}`);
    }
  });

  test.each(["female", "male"] as const)("opens the eye of a %s adult who states nothing within the spread of the survey", (sex) => {
    const [women, men] = [
      { tilt: [2.4, 2.57], crease: [3.39 / 29.69, 1.22 / 29.69] }, { tilt: [0.78, 2.75], crease: [3.35 / 31.15, 1.23 / 31.15] },
    ] as const;
    const { tilt, crease } = sex === "female" ? women : men;
    const { margin, crease: { height } }: IHumanLidOpening = open({}, sex);
    const [inner, outer] = [margin(0, "upper"), margin(1, "upper")];
    const drawn: number = AutoMovieGeometryMath.atan2(outer[1] - inner[1], outer[0] - inner[0]) * 180 / Math.PI;
    // Gao et al. 2025, table 2: the mean of the sex and its spread.
    assert.ok(Math.abs(drawn - tilt[0]) < tilt[1], `tilt ${drawn}`);
    assert.ok(Math.abs(height / LENGTH - crease[0]) < crease[1], `crease ${height}`);
  });

  test("sets the corners as far apart in space as the person's fissure is long", () => {
    for (const eye of [{}, { canthalTilt: 15 }, { palpebralFissureLength: 24 }, { palpebralFissureLength: 34 }]) {
      const { margin } = open(eye);
      const [inner, outer] = [margin(0, "upper"), margin(1, "upper")];
      const length: number = AutoMovieGeometryMath.hypot(outer[0] - inner[0], outer[1] - inner[1], outer[2] - inner[2]);
      // A thousandth of a millimetre lies far below the finest cell of the lids, 0.28 mm.
      assert.ok(Math.abs(length - (eye.palpebralFissureLength ?? LENGTH)) < 1e-3, `${JSON.stringify(eye)}: ${length}`);
    }
  });

  test("creases the skin as deep and as high as the person states", () => {
    for (const creaseHeight of [3.2, 7, 11]) {
      const at = dent({ creaseHeight, creaseDepth: 1.5 });
      const deep: number = at(creaseHeight);
      assert.ok(Math.abs(deep - 1.5) < 0.01, `${creaseHeight}: ${deep}`);
      assert.ok(Math.abs(at(creaseHeight + 6)) < 0.2, `${creaseHeight}`);
    }
  });

  test("the skin over the crease rises out of it once, without a ridge or a second hollow", () => {
    for (const creaseHeight of [3.2, 5, 7]) {
      const at = dent({ creaseHeight, creaseDepth: 1.5 });
      let previous: number = at(creaseHeight);
      for (let over = 0.25; over <= 8; over += 0.25) {
        const deep: number = at(creaseHeight + over);
        assert.ok(deep <= previous + 1e-6 && deep > -1e-6, `${creaseHeight} + ${over}: ${deep} after ${previous}`);
        previous = deep;
      }
    }
  });

  test.each([-8, 0, 11])("both lids share the orbital plane through the join at %i degrees of tilt", (canthalTilt) => {
    const front = (x: number, y: number): number => 104 + (x - 31) / 8 - (y - 1600) / 10;
    for (const creaseDepth of [0, 1]) {
      const measured = open({ canthalTilt, creaseDepth, creaseHeight: 5 });
      for (const lid of [measured, { ...measured, under: 0.44, lap: 0.72 }]) {
        const { rows } = drawHumanLids({ front, steep: () => Math.sqrt(1 + 1 / 64 + 1 / 100) }, lid);
        const seen = new Set<string>();
        for (const row of rows) {
          // The exposed skin runs from the rounded edge to the first
          // point on the back wall. The support clears the whole globe.
          for (const [x, y, z] of row.slice(3, 14)) {
            const d = lid.beside(x - 31, y - 1600);
            if (d < lid.under || d > lid.lap) continue;
            seen.add(y > 1600 ? "upper" : "lower");
            // Millimetre coordinates pass through the eye's local frame.
            assert.ok(Math.abs(z - front(x, y)) < 1e-9, `${x},${y} at ${d}: ${z - front(x, y)} mm`);
          }
        }
        assert.deepEqual(seen, new Set(["upper", "lower"]));
      }
    }
  });

  test("a dormant crease cannot move the brow junction or the uncreased skin", () => {
    const plain = open({ creaseDepth: 0 });
    const drawn = drawHumanLids(FLAT, plain);
    for (const creaseHeight of [0, 3.2, 11, 15]) {
      const lid = open({ creaseHeight, creaseDepth: 0 });
      assert.equal(lid.breadth(0, 1), plain.breadth(0, 1));
      assert.deepEqual(drawHumanLids(FLAT, lid), drawn);
      assert.deepEqual(drawHumanLids(FLAT, { ...plain, crease: { height: creaseHeight, depth: 0 } }), drawn);
    }
  });

  test("draws each distinct pair of corners once and reads the outer pocket edge once", () => {
    const own = open({ canthalTilt: -5, creaseHeight: 7 });
    const requests: string[] = [];
    let outside = 0;
    const drawn = drawHumanLids(FLAT, {
      ...own,
      margin: (share, lid) => {
        if (share === 0 || share === 1) requests.push(lid + share);
        return own.margin(share, lid);
      },
      inner: (share, lid) => {
        if (share === 1 && lid === "upper") ++outside;
        return own.inner(share, lid);
      },
    });
    assert.deepEqual(requests.sort(), ["lower0", "lower1", "upper0", "upper1"]);
    assert.equal(outside, 1);
    assert.deepEqual(drawn, drawHumanLids(FLAT, own));
    assert.notDeepEqual(drawn.rows, drawHumanLids(FLAT, open({ canthalTilt: 10 })).rows);
  });

  test("grows and shrinks whole with the length of the opening", () => {
    const [own, large]: [IHumanLidOpening, IHumanLidOpening] = [open(), open({ palpebralFissureLength: 1.2 * LENGTH })];
    for (const [left, up] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
      assert.ok(Math.abs(large.breadth(left, up) - 1.2 * own.breadth(left, up)) < 1e-9, `${left} ${up}`);
    for (const way of ["height", "depth"] as const) assert.ok(Math.abs(large.crease[way] - 1.2 * own.crease[way]) < 1e-9, way);
  });

  test("widens the lid for a crease that would lie under the skin of the head", () => {
    // The head's skin covers the lid from 10.8 mm over the margin on, 0.67 of 16.1, and 3.2 mm of the lid show over a crease. So 6.7 has its place.
    assert.equal(open({ creaseHeight: 6.7 }).breadth(0, 1), open().breadth(0, 1));
    const high: IHumanLidOpening = open({ creaseHeight: 15 });
    assert.ok(high.lap * high.breadth(0, 1) > 15);
    assert.equal(high.breadth(0, -1), open().breadth(0, -1));
  });

  test("clears the axial sclera and corneal dome of drawHumanEyePocket from the admitted eyeGlobe", () => {
    const own: IAutoMovieHumanEye = { palpebralFissureLength: LENGTH, palpebralFissureHeight: 11 };
    const globeInput = { diameter: 24.2, axialLength: 26, cornealRadius: 9.2 };
    const resolved = resolveHumanEyeGlobe(globeInput);
    const derived = humanEyeGlobeDerive(resolved);
    const wideCornea: IHumanLidOpening = openHumanLids([31, 1600, 80], "female", {
      face: {
        intercanthalWidth: 32,
        eyePair: { left: own, right: own },
        eyeGlobe: { left: globeInput, right: globeInput },
      },
    });
    const pocket = drawHumanEyePocket(wideCornea);
    const radius: number = resolved.radial + 0.2;
    const axialRadius: number = derived.axial + 0.2;
    const corneaRadius: number = resolved.cornealRadius + 0.2;
    assert.ok(pocket.start![2] <= 80 - axialRadius + 1e-9);
    assert.ok(pocket.end![2] >= 80 + Math.max(axialRadius, derived.cornealCentre + corneaRadius) - 1e-9);
    let checkedOffAxisCornea: number = 0;
    let checkedOffAxisSclera: number = 0;
    for (const row of pocket.rows) for (const [x, y, z] of row) {
      const dx: number = x - 31;
      const dy: number = y - 1600;
      const dz: number = z - 80;
      if (dz <= 0) continue;
      const upper: number = wideCornea.shell(radius, dx, dy);
      assert.ok(dz <= upper + 1e-9);
      const off: number = AutoMovieGeometryMath.hypot(dx, dy);
      if (off > 0.5 && off < radius) {
        const ratio: number = off / radius;
        const scleraZ: number = axialRadius * Math.sqrt(Math.max(0, 1 - ratio * ratio));
        const corneaZ: number = off < corneaRadius ? derived.cornealCentre + Math.sqrt(corneaRadius * corneaRadius - off * off) : -Infinity;
        const lower: number = Math.min(Math.max(scleraZ, corneaZ), upper);
        // Medial hemisphere (dx <= 0) stays on the globe radius directly; lateral stretches toward outer corner.
        if (dx <= 0) {
          assert.ok(dz >= lower - 1e-6, `off=${off}: dz=${dz} < lower=${lower}`);
          if (corneaZ > scleraZ) checkedOffAxisCornea++;
          else checkedOffAxisSclera++;
        }
      }
    }
    assert.ok(checkedOffAxisCornea > 0 && checkedOffAxisSclera > 0);
  });
});
