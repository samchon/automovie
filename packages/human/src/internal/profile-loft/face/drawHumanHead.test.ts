import assert from "node:assert/strict";
import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPchip64,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { describe, test } from "vitest";

import { seatHumanHead } from "../limb/seatHumanHead";
import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import type { IHumanMouth } from "./IHumanMouth";
import { borderHumanJaw } from "./borderHumanJaw";
import { drawHumanHead } from "./drawHumanHead";
import { prepareHumanHeadSections } from "./prepareHumanHeadSections";

const RADIUS: number = 80;
const AXIS: number = 60;

/** An upright round post from 1380 to 1680 mm, whose foremost line lies ahead. */
const post: IHumanHead["at"] = (place, turn) => [RADIUS * AutoMovieGeometryMath.cos(turn * Math.PI / 180), 1380 + 100 * place, AXIS + RADIUS * AutoMovieGeometryMath.sin(turn * Math.PI / 180)];

const HEAD: Pick<IHumanHead, "tube" | "jaw" | "at" | "steep" | "landmarks"> = {
  jaw: borderHumanJaw,
  at: post,
  steep: () => 1,
  landmarks: { vertex: [0, 1690, 60], menton: [0, 1470, 115] } as unknown as IHumanHead["landmarks"],
  tube: {
    reach: { from: 0, root: 0, to: 3, depth: 0 },
    girdle: 55,
    frame: () => ({ origin: [0, 1500, AXIS], along: [0, 1, 0], side: [1, 0, 0], front: [0, 0, 1] }),
    placeOf: () => 1.5,
    bearing: () => ({ direction: 90, out: [0, 0, 1] }),
    over: () => 0,
    at: post,
  },
};

/** A mouth 50 mm wide on a level line of the post, with 8 mm of red over and under it. */
const MOUTH: Pick<IHumanMouth, "half" | "lap" | "under" | "beside" | "middle" | "contact"> = {
  half: 25, lap: 6, under: 4,
  beside: (left, height) => Math.max(0, AutoMovieGeometryMath.hypot(Math.max(0, Math.abs(left) - 25), height - 1500) - 8),
  middle: () => 1500,
  contact: (side) => [1500, AXIS + Math.sqrt(RADIUS * RADIUS - 625 * side * side)],
};

/** Lids so far away that the skin of this head never meets them. */
const LID: Pick<IHumanLidOpening, "eye" | "radius" | "beside" | "lap" | "under"> = { eye: [30, 1560, 120], radius: 12, beside: () => 2, lap: 0.7, under: 0.5 };

function draw(mouth: typeof MOUTH = MOUTH): AutoMovieVector3Tuple[] {
  return drawHumanHead(HEAD as IHumanHead, [LID as IHumanLidOpening], mouth as IHumanMouth).rows.flat() as AutoMovieVector3Tuple[];
}

/** Whether a point lies before the axis and so near to the red that it goes under the lips. */
function near([left, height, ahead]: AutoMovieVector3Tuple): boolean {
  return ahead > AXIS && MOUTH.beside(left, height) < MOUTH.lap;
}

test.each([18, 90])("the common neck rows follow a local bend at %i degrees even with a straight nape", (bearing) => {
  const contour: IHumanHead["at"] = (place, turn) => {
    const [x, y, z] = post(place, turn);
    const t = (y - 1430) / 6;
    return [x, y, turn === bearing && Math.abs(t) < Math.PI ? z + 6 * (1 + AutoMovieGeometryMath.cos(t)) : z];
  };
  const sketch = drawHumanHead({
    ...HEAD, at: contour, tube: { ...HEAD.tube, at: contour },
  } as IHumanHead, [LID as IHumanLidOpening], MOUTH as IHumanMouth);
  const index = bearing === 90 ? 70 : 18;
  const angles = sketch.bearings!;
  assert.equal(angles.length, sketch.rows[0]!.length / 2 + 1);
  assert.equal(angles[index], bearing);
  assert.ok(angles.every((turn, i) => !i || turn > angles[i - 1]!));
  const expected = contour(0.5, bearing)[2];
  let maximum = -Infinity;
  for (const row of sketch.rows) {
    const [, y, z] = row[index]!;
    if (Math.abs(y - 1430) <= 18) maximum = Math.max(maximum, z);
    assert.equal(z, row[140 - index]![2]);
  }
  assert.ok(Math.abs(maximum - expected) <= 0.1);
});

test.each([2, 4])("the posterior rows of %i heads follow a curved neck without reading a station twice", (count) => {
  // A cosine cap has radius r at its crest and leaves the straight
  // neck with zero slope. Its two shoulders lie between the coarse rows.
  const costs: { repeated: number; drawn: number; rows: number; error: number }[] = [];
  for (let i = 0; i < count; ++i) {
    const radius = 5 + i;
    const offset = (height: number) => {
      const phase = (height - 1430) / radius;
      return Math.abs(phase) < Math.PI ? radius * (1 + AutoMovieGeometryMath.cos(phase)) : 0;
    };
    const contour: IHumanHead["at"] = (place, turn) => {
      const [x, y, z] = post(place, turn);
      return [x, y, z - Math.max(0, -turn / 90) * offset(y)];
    };
    let drawn = 0;
    let repeated = 0;
    let unsampled = 0;
    const seen = new Set<number>();
    const sketch = drawHumanHead({
      ...HEAD,
      tube: { ...HEAD.tube, at(place, turn) {
        if (turn === -90) {
          if (seen.has(place)) ++repeated;
          seen.add(place);
        }
        return contour(place, turn);
      } },
      at(place, turn, section) {
        ++drawn;
        if (turn < 0) {
          if (!section) ++unsampled;
          else assert.deepEqual(section, contour(place, turn));
        }
        return contour(place, turn);
      },
    } as IHumanHead, [LID as IHumanLidOpening], MOUTH as IHumanMouth);
    let error = 0;
    for (let j = 1; j < sketch.rows.length; ++j) {
      const a = sketch.rows[j - 1]![0]!;
      const b = sketch.rows[j]![0]!;
      const chord = AutoMovieGeometrySolidVector.sub(b, a);
      assert.ok(chord[1] > 0);
      assert.equal(b[2], AXIS - RADIUS - offset(b[1]));
      for (const t of [0.25, 0.5, 0.75]) {
        const y = a[1] + t * chord[1];
        const point: AutoMovieVector3Tuple = [0, y, AXIS - RADIUS - offset(y)];
        error = Math.max(error, AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(point, a), chord)) / AutoMovieGeometrySolidVector.norm(chord));
      }
    }
    assert.equal(unsampled, 0, "every refined posterior point came from the spacing search");
    costs.push({ repeated, drawn, rows: sketch.rows.length, error });
  }
  assert.ok(costs.every(({ error, drawn, rows, repeated }) =>
    error <= 0.1 && drawn === rows * 71 + 1 && repeated === 0), JSON.stringify(costs));
});

test("dense face rows and sparse probes preserve the full meridian at both transitions", () => {
  const turns = [-60, 0, 30, 62, 90];
  const { levels, along } = prepareHumanHeadSections(0, borderHumanJaw, turns);
  const { eurion } = HUMAN_HEAD_SITES.landmarks;
  const scalar = turns.map((turn) => {
    const column = levels.map((place) => along(place, turn));
    return column.every((value, i) => value === levels[i]) ? undefined : new AutoMovieGeometryPchip64(levels, column);
  });
  for (let i = 1; i < levels.length; ++i) {
    const place = levels[i - 1]! + 0.37 * (levels[i]! - levels[i - 1]!);
    if (place >= eurion.place) break;
    for (const k of [2, 4, 0, 3, 1, 2])
      assert.equal(along(place, turns[k]!), scalar[k]?.at(place) ?? place);
  }
});

test.each([2, 4])("the jaw stations are evaluated once per bearing over %i changed heads", (count) => {
  const costs: number[] = [];
  for (let i = 0; i < count; ++i) {
    // The start of the dive varies. The jaw levels must not depend
    // on the person who was drawn immediately before this one.
    const from = i % 2 ? 0.25 : 0;
    const samples: [place: number, turn: number][] = [];
    const reads: number[] = [];
    const head = {
      ...HEAD,
      jaw(turn: number) {
        reads.push(turn);
        return HEAD.jaw(turn);
      },
      tube: { ...HEAD.tube, reach: { ...HEAD.tube.reach, from } },
      at(place: number, turn: number) {
        samples.push([place, turn]);
        return post(place, turn);
      },
    };
    const sketch = drawHumanHead(head as IHumanHead, [LID as IHumanLidOpening], MOUTH as IHumanMouth);
    costs.push(reads.length);
    const turns = samples.slice(0, 71).map(([, turn]) => turn);
    assert.ok(reads.length > 0);
    assert.equal(new Set(reads).size, reads.length);
    assert.ok(reads.every((turn) => turns.includes(turn)));
    const folds = turns.map((turn) => borderHumanJaw(turn));
    const expected: [number, number][] = [];
    for (const p of sketch.places!) {
      for (const [j, turn] of turns.entries()) {
        const a = folds[j]!.place - 1;
        const b = folds[j]!.border - 1.29;
        const level = p <= 1 ? p + a * AutoMovieGeometryUnitStepOperations.smoothstepBetween(from, 1, p)
          : p < 1.29 ? p + a + (b - a) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(1, 1.29, p)
          : p < 1.9 ? p + b * AutoMovieGeometryUnitStepOperations.smoothstepBetween(1.9, 1.29, p)
          : p;
        expected.push([level, turn]);
      }
    }
    expected.push([3, 0]);
    assert.deepEqual(samples, expected);
  }
  assert.ok(costs.every((calls) => calls <= 71), JSON.stringify(costs));
});

test("separate rows follow the throat and the jaw without a turn back on any meridian", () => {
  const { rows, places, start } = drawHumanHead(HEAD as IHumanHead, [LID as IHumanLidOpening], MOUTH as IHumanMouth);
  assert.deepEqual(start, [0, 1380, AXIS]);
  const low = places!.indexOf(1);
  const high = places!.indexOf(1.29);
  assert.ok(low > 0 && high > low);
  // Two landmarks fall between the six-degree columns at the side.
  // Read the discrete row independently of the continuous border.
  for (const site of ["gonion", "jawSide", "jawBack", "jawMiddle", "jawFront", "menton"] as const) {
    const { direction, place } = HUMAN_HEAD_SITES.landmarks[site];
    const row = rows[high]!.slice(0, 71);
    const angles = row.map(([x, , z]) => AutoMovieGeometryMath.atan2(z - AXIS, x) * 180 / Math.PI);
    const next = angles.findIndex((angle) => angle >= direction);
    assert.ok(next > 0);
    const t = (direction - angles[next - 1]!) / (angles[next]! - angles[next - 1]!);
    const y = (1 - t) * row[next - 1]![1] + t * row[next]![1];
    // A one-tenth millimetre step is visible on the neck.
    assert.ok(Math.abs(y - 1380 - 100 * place) < 0.1, `${site} at ${y} mm`);
  }
  for (let j = 0; j < 140; ++j) {
    const [x, , z] = rows[0]![j]!;
    const turn = AutoMovieGeometryMath.atan2(z - AXIS, Math.abs(x)) * 180 / Math.PI;
    const jaw = borderHumanJaw(turn);
    assert.ok(Math.abs(rows[low]![j]![1] - 1380 - 100 * jaw.place) < 1e-9);
    assert.ok(Math.abs(rows[high]![j]![1] - 1380 - 100 * jaw.border) < 1e-9);
    for (let k = 1; k < rows.length; ++k) assert.ok(rows[k]![j]![1] > rows[k - 1]![j]![1]);
  }
});

test("the tilted neck cap follows every column of the drawn head through a displaced root", () => {
  const source = drawHumanHead(HEAD as IHumanHead, [LID as IHumanLidOpening], MOUTH as IHumanMouth);
  const ring = source.rows[0]!;
  // The second ring stands above the dive, with the original unequal
  // intervals between nape, cheek and lips.
  const upper = ring.map(([x, , z]): AutoMovieVector3Tuple => [x, 1440, z - AXIS]);
  const tube: Parameters<typeof seatHumanHead>[1] = {
    reach: { from: 0, root: 1, tip: 3.4, to: 5, depth: 0 },
    at: (p, turn) => [50 * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(turn)), 1080 + 100 * p, 50 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(turn))],
    frame: (p) => ({ ...HEAD.tube.frame(p), origin: [0, 1080 + 100 * p, 0] }),
    placeOf: ([, y]) => (y - 1080) / 100,
    over: ([x, , z]) => AutoMovieGeometryMath.hypot(x, z) - 50,
    bearing: ([x, , z]) => ({ direction: AutoMovieGeometryMath.atan2(z, x) * 180 / Math.PI, out: AutoMovieGeometrySolidVector.unit([x, 0, z])! }),
  };
  assert.equal(ring.length, 140);
  for (const offset of [0, 100]) {
    const lower = upper.map(([x, , z]): AutoMovieVector3Tuple => [x, 1380 + z / 8, z + offset]);
    const { rows, start } = seatHumanHead({ detail: 1, rows: [lower, upper] }, tube, 40, 40);
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(start!, [0, 1380, 0])) < 1e-9);
    assert.deepEqual(rows[1], upper);
    for (const [i, a] of rows[0]!.entries()) {
      const j = (i + 1) % ring.length;
      const b = rows[0]![j]!;
      const c = upper[i]!;
      const d = upper[j]!;
      const ray: AutoMovieVector3Tuple = [c[0], 0, c[2]];
      assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.sub(a, start!), AutoMovieGeometrySolidVector.scale(ray, 20 / RADIUS))) < 1e-9);
      assert.ok(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(a, start!), AutoMovieGeometrySolidVector.sub(b, start!))[1] < 0);
      // Both possible diagonals must give two outward triangles.
      for (const [p, q, r] of [[a, c, d], [a, d, b], [a, c, b], [b, c, d]] as const)
        assert.ok(AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(q, p), AutoMovieGeometrySolidVector.sub(r, p)), ray) > 0, String(i));
    }
  }
});

test.each([0.55, 0.65])("a distinct right lid at distance %f shares the mouth contact only where the skin agrees", (distance) => {
  const right = {
    ...LID,
    beside: (left: number, up: number) => Math.abs(left) < 5 && Math.abs(up) < 5 ? distance : 2,
  };
  const measure = (lids: [IHumanLidOpening, IHumanLidOpening?]) => {
    let contacts = 0;
    const mouth = {
      ...MOUTH,
      contact: (side: number) => {
        ++contacts;
        return MOUTH.contact(side);
      },
    };
    const { rows } = drawHumanHead(HEAD as IHumanHead, lids, mouth as IHumanMouth);
    return { rows, contacts };
  };
  const left = measure([LID as IHumanLidOpening]);
  const paired = measure([LID as IHumanLidOpening, right as IHumanLidOpening]);
  const reflected = measure([right as IHumanLidOpening]);
  assert.notDeepEqual(left.rows, reflected.rows);
  for (const [i, row] of paired.rows.entries()) {
    const split = row.length / 2 + 1;
    assert.deepEqual(row.slice(0, split), left.rows[i]!.slice(0, split));
    assert.deepEqual(row.slice(split), reflected.rows[i]!.slice(split));
  }
  assert.ok(left.contacts > 0);
  assert.equal(paired.contacts, left.contacts);
});

describe("drawHumanHead", () => {
  test("sinks the skin behind the line between the lips under their red, and nowhere else", () => {
    const points: AutoMovieVector3Tuple[] = draw();
    const under: AutoMovieVector3Tuple[] = points.filter((point) => near(point) && MOUTH.beside(point[0], point[1]) === 0 && Math.abs(point[0]) <= MOUTH.half);
    assert.ok(under.length > 0);
    for (const [left, height, ahead] of under)
      assert.ok(ahead < MOUTH.contact(Math.abs(left) / MOUTH.half)[1], `${left}, ${height}: ${ahead}`);
    for (const point of points) if (!near(point))
      assert.ok(Math.abs(AutoMovieGeometryMath.hypot(point[0], point[2] - AXIS) - RADIUS) < 1e-9, point.join(","));
  });

  test("parts from the skin of the lips where that one goes under it, and falls to their floor only nearer to the red", () => {
    const strip: number[] = draw().filter((point) => near(point) && MOUTH.beside(point[0], point[1]) >= MOUTH.under)
      .map(([left, , ahead]) => AXIS + Math.sqrt(RADIUS * RADIUS - left * left) - ahead);
    // ESTIMATE: two skins closer than a tenth of a millimetre show through each other. The lap itself is less than half a millimetre.
    assert.ok(Math.max(...strip) > 0.1 && strip.every((deep) => deep > -1e-9 && deep < 0.5), strip.map((deep) => deep.toFixed(3)).join(" "));
  });

  test.each([1490, 1510])("a mouth at %i mm evaluates its curve only inside its vertical reach", (height) => {
    let reads = 0;
    const line = (side: number) => height - 2 * side * side;
    const middle = Object.assign(
      (side: number) => (++reads, line(side)),
      { range: [height - 2, height] as const },
    );
    const expected = draw({ ...MOUTH, middle: line });
    const points = draw({ ...MOUTH, middle });
    assert.deepEqual(points, expected);
    const candidates = points.filter(([x, y]) =>
      x >= 0 && x <= MOUTH.half + MOUTH.lap &&
      y >= height - 2 - MOUTH.half && y <= height + MOUTH.half);
    assert.ok(reads > 0 && reads <= candidates.length, JSON.stringify({ reads, candidates: candidates.length }));
  });

  test("asks for the depth of the lips only where their skin reaches", () => {
    let asked: number = 0;
    const points: AutoMovieVector3Tuple[] = draw({ ...MOUTH, contact: (side) => (++asked, MOUTH.contact(side)) });
    // The right half mirrors the left one, so it asks for nothing.
    assert.ok(asked > 0 && asked <= points.filter((point) => point[0] >= 0 && near(point)).length, `${asked}`);
  });
});
