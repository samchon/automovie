import { AutoMovieGeometryMath as M, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { humanApproximation as within } from "../../test/skin-rig/humanApproximation";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { HUMAN_MEASURE_RANGES } from "../../measure-landmarks/HUMAN_MEASURE_RANGES";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { perturbHumanSurvey } from "../../test/people/perturbHumanSurvey";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { readHumanMalleoli } from "../../test/skin-rig/readHumanMalleoli";
import { HUMAN_FOOT_FORM } from "./HUMAN_FOOT_FORM";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import { readHumanHeel } from "./readHumanHeel";
import { seatHumanInstep } from "./seatHumanInstep";
import { sketchHumanFoot } from "./sketchHumanFoot";
import { spanHumanHeel } from "./spanHumanHeel";
import { tapeHumanPoints } from "./tapeHumanPoints";

/**
 * Derived: the points of a sketch lie up to 2.2 mm apart on a toe and 9 mm on the foot. Between two of them the skin sags by
 * the square of half that way over twice its radius, 0.1 mm on a tip of 8 mm and 0.2 on a sole of 50, so the lowest point
 * stands up to that over the lowest skin.
 */
const SEEN: number = 0.2;

/** Way in millimetres that a finger does not feel. */
const FELT: number = 0.5;

/** Include two broad cast feet in the same level cuts as the survey controls. */
type FootName = keyof typeof HUMAN_TEST_PEOPLE | "luiza" | "oscar";
const feet = new Map<FootName, ReturnType<typeof drawFoot>>();
afterAll(() => feet.clear());

function standingFoot(name: FootName): ReturnType<typeof drawFoot> {
  const found = feet.get(name);
  if (found) return found;
  const foot = drawFoot(name);
  feet.set(name, foot);
  return foot;
}

function drawFoot(name: FootName) {
  const params = name === "luiza" || name === "oscar" ? HUMAN_CAST[name]!.parameters : HUMAN_TEST_PEOPLE[name].params;
  const joints = humanCanonicalJointsOf(params);
  const body = humanBodyAnatomyResolve(params);
  const { parts, sole } = sketchHumanFoot(joints, body, { girdle: body.ankleCircumference / (2 * Math.PI) }, []);
  return { joints, body, parts, sole };
}

test.each([1, 2])("heel, ball and grounding share a foot for each of %d people", (count): void => {
  const names = (["averageWoman", "averageMan"] as const).slice(0, count);
  const drawings = new Set(names.map((name) => standingFoot(name).parts));
  for (const name of [...names].reverse()) {
    drawings.add(standingFoot(name).parts);
    drawings.add(standingFoot(name).parts);
  }
  assert.equal(drawings.size, count);
});

test.each([4, 8])("a carried instep needs one ray length for each of %d inward crossings", (count): void => {
  let reads = 0;
  let projections = 0;
  const foot = seatHumanInstep({
    reach: { from: 0, to: 1, root: 0, depth: 0 },
    girdle: 45,
    at: (z) => [45, 70, z],
    frame: (z) => ({ origin: [0, 70, z], side: [1, 0, 0], front: [0, 1, 0], along: [0, 0, 1] }),
    placeOf: ([, , z]) => {
      ++projections;
      return z;
    },
    bearing: () => ({ direction: 0, out: [1, 0, 0] }),
    over: ([x], z, contact) => {
      contact?.([45, 70, z], [0, 70, z]);
      return x - 45;
    },
  }, [0, 70, 0], 40);
  // The contact at 45 is carried to 30 + 15 * 10 / (10 + 15).
  let contacts = 0;
  for (let i = 0; i < count; ++i) {
    const z = i / count;
    const sample: AutoMovieVector3Tuple = [37, 70, z];
    Object.defineProperty(sample, 0, { get() {
      ++reads;
      return 37;
    } });
    const distance = foot.over(sample, z, (point, origin) => {
      assert.ok(Math.abs(point[0] - 36) < 0.01);
      assert.deepEqual(origin, [0, 70, z]);
      ++contacts;
    });
    assert.ok(Math.abs(distance - 1) < 0.01);
  }
  // Besides each projection, count the inverse, the direction and
  // the reported contact. A fallback chord is only needed on a miss.
  assert.deepEqual([contacts, reads - projections], [count, 3 * count]);
});

test("the foot turns under both ankle bones without moving the pad or losing its inverse", () => {
  const points: AutoMovieVector3Tuple[] = [[45, 70, 15], [-46, 70, -10], [46, 25, 0], [-49, 70, 80]];
  const fixture: IHumanLimbTube = {
    reach: { from: 0, to: 3, root: 0, depth: 0 },
    girdle: 40,
    at: (place: number) => points[place]!,
    frame: (i) => ({ origin: [0, points[i]![1], points[i]![2]], side: [1, 0, 0], front: [0, 1, 0], along: [0, 0, 1] }),
    placeOf: ([, y, z]) => points.findIndex((p) => p[1] === y && p[2] === z),
    bearing: ([x]) => ({ direction: x < 0 ? 180 : 0, out: [Math.sign(x), 0, 0] }),
    over: ([x], place, contact) => {
      contact?.(points[place]!);
      return Math.abs(x) - Math.abs(points[place]![0]);
    },
  };
  const foot = seatHumanInstep(fixture, [0, 70, 0], 40);
  points.forEach((point, i) => {
    const drawn = foot.at(i, 0);
    if (i < 2) {
      assert.ok(Math.abs(drawn[0]) < 40);
      const sign = Math.sign(point[0]);
      const out = foot.bearing(drawn, i).out;
      assert.ok(Math.abs(out[0] - sign) < 1e-12 && out[1] === 0 && out[2] === 0);
      for (const step of [-0.01, 0.01]) {
        const offset: AutoMovieVector3Tuple = [drawn[0] + sign * step, drawn[1], drawn[2]];
        assert.ok(Math.abs(foot.over(offset, i) - step) < 0.01);
      }
    } else assert.deepEqual(drawn, point);
    assert.ok(Math.abs(foot.over(drawn, i)) < 1e-9);
  });
});

test.each([4, 8])("an unchanged instep needs no frame for %d distance readings", (count): void => {
  let frames = 0;
  const foot = seatHumanInstep({
    reach: { from: 0, to: 1, root: 0, depth: 0 },
    girdle: 20,
    at: (z) => [20, 70, z],
    frame: (z) => {
      ++frames;
      return { origin: [0, 70, z], side: [1, 0, 0], front: [0, 1, 0], along: [0, 0, 1] };
    },
    placeOf: ([, , z]) => z,
    bearing: () => ({ direction: 0, out: [1, 0, 0] }),
    over: ([x], z, contact) => {
      contact?.([20, 70, z]);
      return x - 20;
    },
  }, [0, 70, 0], 40);
  for (let i = 0; i < count; ++i) {
    const z = i / count;
    assert.equal(foot.over([22, 70, z], z), 2);
  }
  const unused = frames;
  let contacts = 0;
  for (let i = 0; i < count; ++i) {
    const z = i / count;
    assert.equal(foot.over([22, 70, z], z, (point, start) => {
      assert.deepEqual([point, start], [[20, 70, z], [0, 70, z]]);
      ++contacts;
    }), 2);
  }
  assert.deepEqual([unused, frames - unused, contacts], [0, count, count]);
});

test.each([1, 2])("the heel caliper cuts no edges ahead of the ankle on %d feet", (count): void => {
  const joints: Record<string, AutoMovieVector3Tuple> = {
    leftFoot: [0, 60, 0], leftHalluxProximal: [-35, 20, 140], leftToe5Proximal: [35, 20, 140],
  };
  // A round section reaches its full width at the upper jaw level.
  let probes = 0;
  const turns = Array.from({ length: 36 }, (_, i) => 10 * i);
  const heel = (offset: number) => readHumanHeel({
    reach: { from: 0, to: 1, root: 0, depth: 0 },
    at: (place, turn) => {
      ++probes;
      const angle = turn * Math.PI / 180;
      return [30 * M.cos(angle), 30 + 30 * M.sin(angle), offset + 100 * place];
    },
  }, joints, turns);
  let reads = 0;
  const row = (i: number) => Array.from({ length: 72 }, (_, j): AutoMovieVector3Tuple => {
    const point: AutoMovieVector3Tuple = [0, 30 + 30 * M.sin(j * Math.PI / 36), 1 + i];
    Object.defineProperty(point, 0, { get() {
      ++reads;
      return 30 * M.cos(j * Math.PI / 36);
    } });
    return point;
  });
  for (let i = 0; i < count; ++i) {
    assert.equal(heel(1 + i), null);
    assert.equal(spanHumanHeel(row, 28, 0, 60), null);
    assert.ok(Math.abs(heel(-19 - i)!.breadth - 60) < 0.01);
  }
  assert.equal(probes, 2 * count * 29 * turns.length);
  assert.equal(reads, 0);
  const behind = (i: number) => row(i).map((point) => {
    point[2] *= -1;
    return point;
  });
  assert.ok(Math.abs(spanHumanHeel(behind, 28, 0, 60)!.breadth - 60) < 0.01);
  assert.ok(reads > 0);
});

test.each([30, 42])("the heel fit shares the chord error with the rounded skin at radius %d", (radius) => {
  const turns = Array.from({ length: 36 }, (_, i) => 10 * i);
  const joints: Record<string, AutoMovieVector3Tuple> = {
    leftFoot: [0, 2 * radius, 0],
    leftHalluxProximal: [-35, 20, 140],
    leftToe5Proximal: [35, 20, 140],
  };
  let reads = 0;
  const heel = readHumanHeel({
    reach: { from: 0, to: 1, root: 0, depth: 0 },
    at: (place, turn) => {
      ++reads;
      const angle = (turn + 5) * Math.PI / 180;
      return [radius * M.cos(angle), radius * (1 + M.sin(angle)), 100 * place - 20];
    },
  }, joints, turns);
  assert.ok(heel);
  // Both jaws fall halfway between columns on a circle. The chord
  // reaches r cos(5°) on either side and the smooth circle reaches r.
  const shared = radius * (1 + M.cos(5 * Math.PI / 180));
  assert.ok(Math.abs(heel.breadth - shared) < 0.002, `${heel.breadth} for ${shared}`);
  assert.equal(reads, 29 * turns.length);
});

test.each([1, 2])("the heel aligns one free row and preserves taped and capped rows for %d sizes", (count) => {
  const turns = Array.from({ length: 36 }, (_, i) => 10 * i);
  for (let size = 1; size <= count; ++size) {
    const joints: Record<string, AutoMovieVector3Tuple> = {
      leftFoot: [0, 60 * size, 0],
      leftHalluxProximal: [-35 * size, 20 * size, 140 * size],
      leftToe5Proximal: [35 * size, 20 * size, 140 * size],
    };
    const at = (place: number, angle: number): AutoMovieVector3Tuple => [
      30 * size * M.cos(angle * Math.PI / 180),
      30 * size * (1 + M.sin(angle * Math.PI / 180)),
      (100 * place - 19) * size,
    ];
    const heel = readHumanHeel({ at, reach: { from: 0, to: 1, root: 0, depth: 0 } }, joints, turns);
    assert.ok(heel);
    const places = [0, 0.1, 0.2, 0.3, 0.4];
    const rows = places.map((place) => turns.map((angle) => at(place, angle)));
    const sketch = { places, rows, detail: 1 };
    let reads = 0;
    const measure = (place: number, angle: number): AutoMovieVector3Tuple => {
      ++reads;
      return at(place, angle);
    };
    assert.equal(heel.align(sketch, measure, [0.2]), sketch);
    assert.equal(reads, 0);
    const aligned = heel.align(sketch, measure, []);
    assert.equal(reads, turns.length);
    assert.deepEqual(aligned.places, [0, 0.1, 0.19, 0.3, 0.4]);
    assert.equal(aligned.rows.length, rows.length);
    for (const [i, row] of aligned.rows.entries()) {
      if (i === 2) assert.ok(row.every((point) => point[2] === 0));
      else assert.equal(row, rows[i]);
    }
    assert.equal(sketch.places[2], 0.2);
    assert.equal(rows[2]![0]![2], size);
  }
});

test("an oblique ray at the instep counts millimetres from the carried surface", () => {
  const radius = M.hypot(45, 20);
  let overCalls: number = 0;
  const fixture: IHumanLimbTube = {
    reach: { from: 0, to: 1, root: 0, depth: 0 },
    girdle: radius,
    at: (z, turn) => [radius * M.cos(turn * Math.PI / 180), 70 + radius * M.sin(turn * Math.PI / 180), z],
    frame: (z) => ({ origin: [0, 70, z], side: [1, 0, 0], front: [0, 1, 0], along: [0, 0, 1] }),
    placeOf: ([, , z]) => z,
    bearing: ([x, y]) => {
      const size = M.hypot(x, y - 70);
      return { direction: M.atan2(y - 70, x) * 180 / Math.PI, out: [x / size, (y - 70) / size, 0] };
    },
    over: ([x, y], z, contact) => {
      ++overCalls;
      const size = M.hypot(x, y - 70);
      const scale = radius / (size || 1);
      contact?.([x * scale, 70 + (y - 70) * scale, z], [0, 70, z]);
      return size - radius;
    },
  };
  const foot = seatHumanInstep(fixture, [0, 70, 0], 40);
  for (const sign of [-1, 1]) {
    const distance = M.hypot(36, 20);
    const point: AutoMovieVector3Tuple = [sign * 36, 90, 0];
    const { out } = foot.bearing(point, 0);
    assert.ok(Math.abs(out[0] - sign * 36 / distance) < 1e-12);
    assert.ok(Math.abs(out[1] - 20 / distance) < 1e-12);
    for (const step of [-1, -0.01, 0.01, 1]) {
      const sample: AutoMovieVector3Tuple = [point[0] + step * out[0], point[1] + step * out[1], 0];
      let contacts = 0;
      const before = overCalls;
      const gap = foot.over(sample, 0, (hit) => {
        ++contacts;
        assert.ok(M.hypot(hit[0] - point[0], hit[1] - point[1]) < 0.01);
      });
      assert.equal(contacts, 1);
      assert.ok(Math.abs(gap - step) < 0.01, `${gap} vs ${step}`);
      // Stopping at 0.01 mm takes at most 8 `over` calls (1 initial + bracket/Illinois); refining to 1e-9 mm took 11+.
      assert.ok(overCalls - before <= 8, `${overCalls - before} over calls at step ${step}`);
    }
  }
});

/** A missing projection gives no evidence that the endpoint is buried. */
function outsideFoot(
  points: readonly AutoMovieVector3Tuple[], height: number, sole: Pick<IHumanLimbTube, "placeOf" | "over">,
): string[] {
  return points.flatMap((point) => {
    if (point[1] >= height) return [];
    const place = sole.placeOf(point);
    const out = place === null ? null : sole.over(point, place);
    if (out !== null && out <= FELT) return [];
    return [`${out === null ? "unmeasured" : out.toFixed(1)} at ${point.map((one) => one.toFixed(0)).join(" ")}`];
  });
}

test("the lower leg needs a measured projection at every point below half ankle height", (): void => {
  let projected = 0;
  let measured = 0;
  const outside = outsideFoot([[0, 11, 0], [1, 9, 0], [2, 9, 0], [3, 9, 0], [4, 9, 0]], 10, {
    placeOf: ([x]) => { ++projected; return x === 1 ? null : x; },
    over: (_, x) => { ++measured; return x - 2.5; },
  });
  assert.deepEqual(outside, ["unmeasured at 1 9 0", "1.5 at 4 9 0"]);
  assert.deepEqual([projected, measured], [4, 3]);
});

test.each(["averageWoman", "averageMan", "smallWoman", "largeWoman", "largeMan", "heavyMan"] as const)(
  "the leg of %s lies inside the foot from half the height of the ankle down", (name): void => {
    const { joints, sketches, sole } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params, undefined, "leg");
    const { rows, end } = sketches.leg!;
    assert.ok(end, "The lower leg must end at a measured point.");
    assert.deepEqual(outsideFoot([...rows.flat(), end], joints.leftFoot![1] / 2, sole), []);
  },
);

/** Points in which the edges of a skin cross a level. */
function crossLevel(rows: readonly (readonly AutoMovieVector3Tuple[])[], level: number): AutoMovieVector3Tuple[] {
  const cross = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple[] =>
    a[1] < level === b[1] < level ? [] : [V.add(a, V.scale(V.sub(b, a), (level - a[1]) / (b[1] - a[1])))];
  return rows.flatMap((row, i) => row.flatMap((point, j) =>
    [...cross(point, row[(j + 1) % row.length]!), ...(i ? cross(point, rows[i - 1]![j]!) : [])]));
}

test.each(["ilyas", "ren"])("the rotating ankle caliper on %s holds both bones above the heel", (name): void => {
  const { joints, body, sketches: { leg, foot } } = drawHumanTestBody(HUMAN_CAST[name]!.parameters, undefined, "leg");
  const [x, y, z] = joints.leftFoot!;
  const points = [leg!, foot!].flatMap(({ rows }) => crossLevel(rows, y))
    .map(([left, up, ahead]) => ({ x: left, y: up, z: ahead }));
  const width = readHumanMalleoli(points, { x, y, z });
  assert.ok(within.size(width, body.bimalleolarBreadth), `${width} for ${body.bimalleolarBreadth}`);
});

test.each(["averageWoman", "averageMan", "smallWoman", "largeWoman", "largeMan", "heavyMan"] as const)(
  "the heel of %s has its stated breadth where it is broadest behind the ankle", (name): void => {
    const { joints, body, parts } = standingFoot(name);
    checkHeel(joints, body.heelBreadth, parts.foot!.rows);
  },
);

test("an altered heel reaches both jaws in at most one extra correction without drawing toes", () => {
  const { params } = HUMAN_TEST_PEOPLE.averageWoman;
  const body = perturbHumanSurvey(params);
  const joints = humanCanonicalJointsOf({ ...params, body: { ...params.body, anatomy: body } });
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const { parts, fitRounds } = sketchHumanFoot(
    joints, body, { girdle: body.ankleCircumference / (2 * Math.PI) }, notes, { toes: {} },
  );
  assert.deepEqual(Object.keys(parts), ["foot"]);
  assert.deepEqual(notes, []);
  assert.ok(fitRounds.length >= 2 && fitRounds.length <= 3);
  checkHeel(joints, body.heelBreadth, parts.foot!.rows);
});

/** Take independent level cuts through the finished drawing, including any moved row. */
function checkHeel(
  joints: ReturnType<typeof humanCanonicalJointsOf>, asked: number, rows: Parameters<typeof crossLevel>[0],
): void {
  const ankle: AutoMovieVector3Tuple = joints.leftFoot!;
  const heads: AutoMovieVector3Tuple = V.scale(V.add(joints.leftHalluxProximal!, joints.leftToe5Proximal!), 0.5);
  // Square to the long axis of the foot, which a heavy man's second toe leaves by 6 degrees.
  const ahead: AutoMovieVector3Tuple = V.unit([heads[0] - ankle[0], 0, heads[2] - ankle[2]])!;
  const across: AutoMovieVector3Tuple = V.cross([0, 1, 0], ahead);
  const { between: [low, high] } = HUMAN_MEASURE_RANGES.heelBreadth({ joints });
  const breadth: number = Math.max(...Array.from({ length: 49 }, (_, i) => {
    const level: number = low.point[1] + (high.point[1] - low.point[1]) * i / 48;
    const ways: number[] = crossLevel(rows, level).map((point) => V.sub(point, ankle))
      .filter((off) => V.dot(off, ahead) <= 0).map((off) => V.dot(off, across));
    return Math.max(...ways) - Math.min(...ways);
  }));
  // The bound of the whole survey.
  assert.ok(within.size(breadth, asked), `${breadth} for ${asked}`);
}

test.each(["averageWoman", "averageMan", "smallWoman", "largeWoman", "largeMan", "heavyMan", "luiza", "oscar"] as const)(
  "the sole of %s bears on the heads of the metatarsals", (name): void => {
    const { joints, body, sole, parts } = standingFoot(name);
    const { rows, places } = parts.foot!;
    // The section that is taped as the ball passes over the first and the fifth head.
    const heads: number = HUMAN_FOOT_FORM.stations.find(({ calipers }) => calipers?.[0] === "ballBreadth")!.place;
    const height: number = Math.min(...rows[places!.indexOf(heads)]!.map(([, y]) => y));
    assert.ok(height < FELT, `${height.toFixed(2)} over the ground`);
    // The toe join closes on a round end. Weighting that ring towards the
    // metatarsals moved the surface between the second and third toes.
    for (const i of [0, rows.length - 1]) {
      const row = rows[i]!;
      for (const [k, point] of row.entries())
        assert.deepEqual(point, sole.at(places![i]!, 360 * k / row.length));
    }
    // On a broad ball a uniform angular step cuts through both rounded sides.
    // The tape crosses the actual chords in the upright plane of the two heads.
    const { point, normal } = HUMAN_MEASURE_PLANES.ballOfFootCircumference({ joints });
    const cut: [number, number][] = [];
    const edge = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): void => {
      const from = V.dot(V.sub(a, point), normal);
      const to = V.dot(V.sub(b, point), normal);
      if ((from < 0) === (to < 0)) return;
      const [x, y, z] = V.add(a, V.scale(V.sub(b, a), from / (from - to)));
      cut.push([x * normal[2] - z * normal[0], y]);
    };
    for (const [i, row] of rows.entries()) {
      assert.ok(row.length <= 36);
      for (const [j, a] of row.entries()) {
        edge(a, row[(j + 1) % row.length]!);
        if (i > 0) edge(a, rows[i - 1]![j]!);
      }
    }
    const tape = tapeHumanPoints(cut);
    assert.ok(within.size(tape, body.ballOfFootCircumference), `${tape} for ${body.ballOfFootCircumference}`);
  },
);

describe("Skip unrelated joint getters unsupported heel cuts and idle toe frames", () => {
  test.each(["averageWoman", "averageMan"] as const)("the second fit of the foot of %s starts where the first one rested", (name): void => {
    const { params } = HUMAN_TEST_PEOPLE[name];
    const [joints, body] = [humanCanonicalJointsOf(params), humanBodyAnatomyResolve(params)];
    const ankle = { girdle: body.ankleCircumference / (2 * Math.PI) };
    let reads = 0;
    let loads = 0;
    let unrelated = 0;
    const fitWith = (heelBreadth: number | undefined) => {
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const sizes = {
        ...body, heelBreadth,
        get mass(): number {
          ++loads;
          return 70;
        },
        get kneeCircumference(): number {
          ++reads;
          return body.kneeCircumference;
        },
      };
      const bones = {
        ...joints,
        get unusedJoint(): AutoMovieVector3Tuple {
          ++unrelated;
          return [1, 2, 3];
        },
      };
      const result = sketchHumanFoot(bones, sizes, ankle, notes);
      assert.deepEqual(notes, []);
      return result;
    };
    // Without a stated heel there is one fit. From cold the second one takes as many rounds again.
    const both = fitWith(body.heelBreadth);
    const first = [reads, loads, unrelated];
    const once = fitWith(undefined);
    assert.deepEqual([once.fitRounds.length, both.fitRounds.length], [1, 2]);
    assert.ok(once.rounds > 0 && both.rounds < 1.7 * once.rounds, `${both.rounds} (${both.fitRounds.join("+")}) for ${once.rounds}`);
    assert.deepEqual([first, [reads, loads, unrelated]], [[0, 0, 0], [0, 0, 0]]);
    const again = fitWith(body.heelBreadth);
    assert.deepEqual(again.parts, both.parts);
    assert.deepEqual(again.fitRounds, both.fitRounds);
    assert.deepEqual([reads, loads, unrelated], [0, 0, 0]);
  });
});

test("a custom foot without digits reads its own tape and reports a missing joint in order", () => {
  const { params } = HUMAN_TEST_PEOPLE.averageWoman;
  const body = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const ankle = { girdle: body.ankleCircumference / (2 * Math.PI) };
  let requested = 0;
  let unused = 0;
  const sizes = {
    ...body,
    get kneeCircumference() {
      ++requested;
      return body.ballOfFootCircumference;
    },
  };
  const bones = {
    ...joints,
    get leftHalluxDistal(): AutoMovieVector3Tuple {
      ++unused;
      return joints.leftHalluxDistal!;
    },
  };
  const stations = HUMAN_FOOT_FORM.stations.map((station) => ({
    ...station, girth: { kneeCircumference: station.girth.ballOfFootCircumference! },
  }));
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const custom = sketchHumanFoot(bones, sizes, ankle, notes, { foot: { ...HUMAN_FOOT_FORM, stations }, toes: {} });
  assert.ok(requested > 0);
  assert.equal(unused, 0);
  assert.deepEqual(Object.keys(custom.parts), ["foot"]);
  const reference: IAutoMovieConstructionDiagnostic[] = [];
  const plain = sketchHumanFoot(joints, body, ankle, reference, { foot: HUMAN_FOOT_FORM, toes: {} });
  assert.deepEqual(custom.parts, plain.parts);
  assert.deepEqual(notes, reference);
  assert.throws(() => sketchHumanFoot({}, body, ankle, [], { foot: HUMAN_FOOT_FORM, toes: {} }),
    { name: "RangeError", message: "Missing joint: leftFoot" });
});

test.each(Object.keys(HUMAN_TEST_PEOPLE) as (keyof typeof HUMAN_TEST_PEOPLE)[])(
  "heel, ball and every toe of %s stand on the ground", (name): void => {
    const { parts } = standingFoot(name);
    const lowest = (rows: readonly (readonly AutoMovieVector3Tuple[])[]): number => Math.min(...rows.flat().map(([, y]) => y));
    const { rows, places } = parts.foot!;
    const heights: Record<string, number> = {
      heel: lowest(rows.filter((_, i) => places![i]! < 0.4)),
      ball: lowest(rows.filter((_, i) => places![i]! > 0.6)),
      ...Object.fromEntries(Object.keys(HUMAN_TOE_FORMS).map((toe) => [toe, lowest(parts[toe]!.rows)])),
      // A toe leaves the skin of the foot behind its first joint.
      ...Object.fromEntries(Object.keys(HUMAN_TOE_FORMS).map((toe) =>
        [`${toe}Tip`, lowest(parts[toe]!.rows.filter((_, i) => parts[toe]!.places![i]! > 1.2))])),
    };
    const told: string = Object.entries(heights).map(([part, height]) => `${part} ${height.toFixed(2)}`).join(", ");
    assert.ok(Object.entries(heights).every(([part, height]) => part.endsWith("toe") ? height > -SEEN : Math.abs(height) < SEEN), told);
  },
);
