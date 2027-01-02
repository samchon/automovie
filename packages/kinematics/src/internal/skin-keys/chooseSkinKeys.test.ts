import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieSkinTrack,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsSkinKeys } from "../../services/AutoMovieKinematicsSkinKeys";
import { AutoMovieKinematicsTieCarrying } from "../../services/AutoMovieKinematicsTieCarrying";
import { dressTube } from "../test/dressTube";
import { foldTube } from "../test/foldTube";

/** Seconds from one picture to the next. */
const STEP: number = 1 / 30;

type Skin = AutoMovieGeometrySkinKeys.ISkin;
type Surface = Pick<IAutoMovieSkinTrack.IKey["surface"], "unit" | "vertices" | "shifts"> & {
  readonly corrected: ArrayLike<number>;
};

/** The displacement of every vertex of a skin, xyz in metres. */
function displace({ mesh, reach }: Skin, { corrected, unit, vertices, shifts }: Surface): Float64Array {
  const out: Float64Array = new Float64Array(mesh.positions.length);
  for (let i: number = 0; i < corrected.length; ++i) out[3 * reach[Math.floor(i / 3)]! + (i % 3)] = unit * corrected[i]!;
  for (let i: number = 0; i < shifts.length; ++i) out[3 * vertices[Math.floor(i / 3)]! + (i % 3)]! += shifts[i]!;
  return out;
}

/**
 * Compare the chosen keys of one skin with a solve of its own at every picture.
 *
 * @param bendAt The bend of the tube at a second, degrees.
 * @param limit How far a vertex may be off, metres.
 */
function compare(
  { motion, model, prepared, skin, bendAt, limit }: {
    readonly motion: IAutoMovieStagedMotion;
    readonly model: IAutoMovieModel;
    readonly prepared: AutoMovieGeometrySkinKeys.IModel;
    readonly skin: Skin;
    readonly bendAt: (second: number) => number;
    readonly limit: number;
  },
) {
  let solves: number = 0;
  const bends: number[] = [];
  const counted: Skin = {
    ...skin,
    solve: (posed) => {
      ++solves;
      bends.push(posed.values[0]!);
      return skin.solve(posed);
    },
  };
  const answer = AutoMovieKinematicsSkinKeys.choose({
    motion, body: 0, model, prepared: { ...prepared, skins: [counted] }, interval: motion.interval,
  });
  assert.ok(answer.success);
  assert.equal(answer.value.length, 1);
  const { keys }: IAutoMovieSkinTrack = answer.value[0]!;
  const drawn = AutoMovieKinematicsSkinKeys.follow(motion.bodies[0]!.rig, model.rig!);
  const places: readonly Float64Array[] = keys.map(({ surface }) => displace(skin, surface));
  const { start, end } = motion.interval;
  assert.equal(keys[0]!.second, start);
  assert.equal(keys.at(-1)!.second, end);
  const pictures: number = Math.round((end - start) / STEP);
  const secondAt = (picture: number): number => picture === pictures ? end : start + (picture * (end - start)) / pictures;
  const solveAt = (second: number): Float64Array =>
    displace(skin, skin.solve(drawn.pose(Float64Array.of(bendAt(second)))));
  /** The vertex that lies farthest from the blend of two surfaces, in limits. */
  const farthest = (from: Float64Array, to: Float64Array, share: number, solved: Float64Array) => {
    const found = { miss: 0, vertex: -1 };
    for (let at: number = 0; at < solved.length; at += 3) {
      const miss: number = Math.hypot(...[0, 1, 2].map((axis) =>
        (1 - share) * from[at + axis]! + share * to[at + axis]! - solved[at + axis]!)) / limit;
      assert.ok(miss >= 0, `invalid distance at vertex ${at / 3}`);
      if (miss > found.miss) Object.assign(found, { miss, vertex: at / 3 });
    }
    return found;
  };
  const chosenAt = (second: number, solved: Float64Array) => {
    const next: number = Math.max(1, keys.findIndex((key) => key.second >= second));
    const [from, to] = [keys[next - 1]!.second, keys[next]!.second];
    return { ...farthest(places[next - 1]!, places[next]!, (second - from) / (to - from), solved), second };
  };
  const all: readonly Float64Array[] = Array.from({ length: pictures + 1 }, (_, picture) => solveAt(secondAt(picture)));
  const still: Float64Array = new Float64Array(all[0]!.length);
  const moved: number = limit * Math.max(...all.map((solved) => farthest(still, still, 0, solved).miss));
  const worse = <T extends { readonly miss: number }>(a: T, b: T): T => b.miss > a.miss ? b : a;
  const worst = all.map((solved, picture) => chosenAt(secondAt(picture), solved)).reduce(worse);
  // Half of the way between two pictures, where a solve of every picture blends too.
  const halves = all.slice(1).map((to, picture) => {
    const second: number = (secondAt(picture) + secondAt(picture + 1)) / 2;
    const solved: Float64Array = solveAt(second);
    return { chosen: chosenAt(second, solved), control: { ...farthest(all[picture]!, to, 0.5, solved), second } };
  });
  const between = halves.map(({ chosen }) => chosen).reduce(worse);
  const control = halves.map((half) => half.control).reduce(worse);
  const warnings = answer.warnings ?? [];
  assert.ok(warnings.length <= 1);
  if (warnings.length) {
    assert.equal(warnings[0]!.kind, "undecided");
    assert.deepEqual(warnings[0]!.segments, ["model", "parts", skin.part]);
  }
  const result = {
    ...worst, between, control, solves, keys: keys.length, pictures: all.length,
    fallback: warnings[0]?.value ?? 0, distinctBends: new Set(bends).size, bends,
  };
  assert.ok(moved > limit, "the rest surface alone would fail");
  assert.ok(worst.miss <= 1 && between.miss <= 1, JSON.stringify(result));
  return result;
}

/** A motion of one bend that `foldTube` stages, by cubics that each last as long as given. */
function bend(motion: IAutoMovieStagedMotion, times: readonly number[], coefficients: readonly number[]) {
  const interval = { start: times[0]!, end: times.at(-1)! };
  const [curve, ...others] = motion.curves;
  const ends: Float64Array = Float64Array.of(interval.start, interval.end);
  const played: IAutoMovieStagedMotion = {
    ...motion, interval,
    curves: [
      { ...curve!, times: Float64Array.from(times), coefficients: Float64Array.from(coefficients) },
      ...others.map((other) => ({ ...other, times: ends })),
    ],
    bodies: motion.bodies.map((body) => ({
      ...body, exists: [interval], placements: body.placements.map((placement) => ({ ...placement, interval })),
    })),
  };
  const bendAt = (second: number): number => {
    const piece: number = times.slice(1, -1).filter((time) => time <= second).length;
    const t: number = second - times[piece]!;
    const [a, b, c, d] = coefficients.slice(4 * piece, 4 * piece + 4) as [number, number, number, number];
    return a + t * (b + t * (c + t * d));
  };
  return { motion: played, bendAt };
}

/** Bends with a corner in their rate, with none, and one that goes and returns three times. */
const PATHS: Readonly<Record<string, readonly [readonly number[], (most: number) => readonly number[]]>> = {
  corner: [[0, 1, 2], (most) => [0, most, 0, 0, most, -most, 0, 0]],
  smooth: [[0, 1, 2], (most) => [0, 0, 3 * most, -2 * most, most, 0, -3 * most, 2 * most]],
  beating: [[0, 1 / 3, 2 / 3, 1, 4 / 3, 5 / 3, 2], (most) => [0, 1, 2].flatMap(() =>
    [0, 0, 27 * most, -54 * most, most, 0, -27 * most, 54 * most])],
};

/** The tube with a driven bulge and a fairing in the place of its contact. */
function shapeTube(model: IAutoMovieModel): IAutoMovieModel {
  const [part] = model.parts;
  assert.ok(part?.geometry.type === "mesh");
  const { mesh } = part.geometry;
  const middle: readonly number[] = Array.from({ length: 5 * 16 }, (_, at) => 6 * 16 + at);
  const shaped: IAutoMovieMesh = {
    ...mesh, contact: undefined,
    skin: { ...mesh.skin!, correctives: {
      moved: [...middle],
      folds: [{
        center: { x: 0, y: 1, z: 0 }, radius: { x: 0.4, y: 0.4, z: 0.4 }, plateau: 0.25, share: 0.5, passes: 4, from: 0.3, to: 1.2,
        swings: [{ bone: "upper", parent: "lower", axis: { x: 0, y: 1, z: 0 }, toward: { x: 0, y: 0, z: 1 } }],
      }],
    } },
    targets: [{
      name: "bulge", normals: null, indices: [...middle],
      positions: middle.flatMap((vertex) => [0.2 * mesh.positions[3 * vertex]!, 0, 0.2 * mesh.positions[3 * vertex + 2]!]),
      // It comes and goes between two bends of the way.
      weight: { factors: [{
        coordinate: { of: "fold", axis: "bend" },
        curve: { points: [{ source: 40, output: 0 }, { source: 60, output: 1 }, { source: 70, output: 0.3 }, { source: 100, output: 0.6 }] },
      }] },
    }],
  };
  return { ...model, parts: [{ ...part, geometry: { type: "mesh", mesh: shaped } }] };
}

test("a smooth stop keeps the whole certified hold between two moving pieces", () => {
  const { motion: source, model } = foldTube();
  const { motion } = bend(source, [0, 1, 2, 3], [
    0, 0, 3, -2, 1, 0, 0, 0, 1, 0, -3, 2,
  ]);
  const answer = AutoMovieKinematicsSkinKeys.choose({ motion, body: 0, model, interval: motion.interval });
  assert.ok(answer.success);
  const { keys } = answer.value[0]!;
  const first = keys.findIndex(({ second }) => second === 1);
  assert.ok(first > 0);
  assert.equal(keys[0]!.second, 0);
  assert.equal(keys.at(-1)!.second, 3);
  assert.equal(keys[first]!.heldUntil, 2);
  assert.equal(keys[first + 1]!.second, 2);
  assert.deepEqual(keys[first]!.surface, keys[first + 1]!.surface);
  assert.ok(keys.every(({ heldUntil }, i) => i === first || heldUntil === undefined));
  assert.ok(keys.every(({ second }, i) => !i || second > keys[i - 1]!.second));
});

test("a skin cut keeps the active cubic basis and both limits at the next knot", () => {
  const { motion: source, model } = foldTube();
  const angle = 179.9;
  const { motion } = bend(source, [0, 1, 2, 3], [
    0, 0, 0, 0, 0, 0, 3 * angle, -2 * angle, angle, 0, -3 * angle, 2 * angle,
  ]);
  const interval = { start: 1.99, end: 2 };
  const props = { motion, body: 0, interval };
  const cut = AutoMovieKinematicsSkinKeys.cut(props);
  const { valuesAt } = AutoMovieKinematicsTieCarrying;
  assert.deepEqual(cut.interval, interval);
  assert.deepEqual(cut.curves[0]!.times, Float64Array.of(1, 2));
  assert.deepEqual(cut.curves[0]!.coefficients, motion.curves[0]!.coefficients.slice(4, 8));
  assert.deepEqual(AutoMovieKinematicsSkinKeys.cut({ ...props, motion: cut }), cut);
  for (const second of [1.99, 1.995, 2])
    for (const side of ["left", "right"] as const)
      assert.deepEqual(valuesAt(cut, 0, second, side), valuesAt(motion, 0, second, side));
  assert.equal(valuesAt(cut, 0, 2, "right")[0], angle);
  const point = AutoMovieKinematicsSkinKeys.cut({ ...props, interval: { start: 2, end: 2 } });
  assert.equal(valuesAt(point, 0, 2, "right")[0], angle);
  const pictures = [1.99, 1.995, 2];
  assert.deepEqual(AutoMovieKinematicsSkinKeys.choose({ ...props, model, motion: cut, pictures }),
    AutoMovieKinematicsSkinKeys.choose({ ...props, model, pictures }));
});

test("a skin cut at a repeated jump keeps the rise and the final terminal on their own sides", () => {
  const { motion: source } = foldTube();
  const { motion } = bend(source, [0, 2], [0, 0, 0, 0]);
  const [curve, ...rest] = motion.curves;
  const repeated = {
    ...curve!, times: Float64Array.of(0, 1), coefficients: Float64Array.of(8, 16, 0, 0),
    repeats: { count: 2, rise: Float64Array.of(32) }, terminal: Float64Array.of(64),
  };
  const { valuesAt } = AutoMovieKinematicsTieCarrying;
  for (const [end, incoming, outgoing] of [[1, 24, 40], [2, 56, 96]] as const) {
    const cut = AutoMovieKinematicsSkinKeys.cut({
      motion: { ...motion, curves: [repeated, ...rest] }, body: 0, interval: { start: end - 0.25, end },
    });
    assert.equal(valuesAt(cut, 0, end - 0.125, "right")[0], incoming - 2);
    assert.equal(valuesAt(cut, 0, end, "left")[0], incoming);
    assert.equal(valuesAt(cut, 0, end, "right")[0], outgoing);
  }
});

test("a skin cut outside the coordinate pieces holds the nearest value", () => {
  const { motion: source } = foldTube();
  const { motion } = bend(source, [0, 2], [0, 0, 0, 0]);
  const [curve, ...rest] = motion.curves;
  const short = {
    ...curve!, times: Float64Array.of(0.5, 1.5), coefficients: Float64Array.of(8, 16, 0, 0),
    terminal: Float64Array.of(64),
  };
  for (const [start, end, value] of [[0, 0.25, 8], [1.75, 2, 64]] as const) {
    const cut = AutoMovieKinematicsSkinKeys.cut({
      motion: { ...motion, curves: [short, ...rest] }, body: 0, interval: { start, end },
    });
    assert.deepEqual(cut.curves[0]!.times, Float64Array.of(start, end));
    for (const side of ["left", "right"] as const)
      for (const at of [start, end])
        assert.equal(AutoMovieKinematicsTieCarrying.valuesAt(cut, 0, at, side)[0], value);
  }
});

test("a terminal jump between two held poses keeps both solved sides", () => {
  const { motion: source, model } = foldTube();
  const { motion } = bend(source, [0, 1], [0, 0, 0, 0]);
  const [curve, ...rest] = motion.curves;
  const prepared = AutoMovieGeometrySkinKeys.prepareModel(model);
  const skin = prepared.skins[0]!;
  const drawn = AutoMovieKinematicsSkinKeys.follow(motion.bodies[0]!.rig, model.rig!);
  const surfaces = [0, 140].map((angle) => {
    const posed = drawn.pose(Float64Array.of(angle));
    return skin.shade(posed, skin.solve(posed));
  });
  const changed = { ...curve!, times: Float64Array.of(0, 0.5), terminal: Float64Array.of(140) };
  const answer = AutoMovieKinematicsSkinKeys.choose({
    motion: { ...motion, curves: [changed, ...rest] }, body: 0, model, prepared, interval: motion.interval,
  });
  assert.ok(answer.success);
  const { keys } = answer.value[0]!;
  assert.deepEqual(keys.map(({ second }) => second), [0, 0.5, 0.5, 1]);
  assert.deepEqual(keys.map(({ heldUntil }) => heldUntil), [0.5, undefined, 1, undefined]);
  assert.deepEqual(keys.map(({ surface }) => surface), [surfaces[0], surfaces[0], surfaces[1], surfaces[1]]);
  assert.deepEqual(answer.warnings ?? [], []);
});

test("exact exposures keep the outgoing pose at a window end on a jump", () => {
  const { motion: source, model } = foldTube();
  const { motion } = bend(source, [0, 1, 2], [0, 0, 0, 0, 140, 0, 0, 0]);
  const prepared = AutoMovieGeometrySkinKeys.prepareModel(model);
  const skin = prepared.skins[0]!;
  const drawn = AutoMovieKinematicsSkinKeys.follow(motion.bodies[0]!.rig, model.rig!);
  const surfaces = [0, 140].map((angle) => {
    const pose = drawn.pose(Float64Array.of(angle));
    return skin.shade(pose, skin.solve(pose));
  });
  let solves = 0;
  let meshReads = 0;
  const counted: Skin = {
    ...skin,
    get mesh() {
      ++meshReads;
      return skin.mesh;
    },
    solve: (pose) => (++solves, skin.solve(pose)),
  };
  const props = { motion, model, body: 0, interval: { start: 0.25, end: 1 } };
  const exact = AutoMovieKinematicsSkinKeys.choose({
    ...props, prepared: { ...prepared, skins: [counted] }, pictures: [1, 0.25, 1],
  });
  assert.ok(exact.success);
  assert.deepEqual(exact.warnings ?? [], []);
  assert.equal(exact.value[0]!.keys[0]!.heldUntil, undefined);
  assert.deepEqual(exact.value[0]!.keys, [{ second: 0.25, surface: surfaces[0] }, { second: 1, surface: surfaces[1] }]);
  assert.equal(solves, 2);
  assert.equal(meshReads, 0);
  const preview = AutoMovieKinematicsSkinKeys.choose(props);
  assert.ok(preview.success);
  assert.deepEqual(preview.value[0]!.keys.at(-1)!.surface, surfaces[0]);
  const cut = AutoMovieKinematicsSkinKeys.cut(props);
  const fromCut = AutoMovieKinematicsSkinKeys.choose({
    ...props, motion: cut, prepared: { ...prepared, skins: [counted] }, pictures: [0.25, 1],
  });
  assert.deepEqual(fromCut, exact);
  assert.equal(solves, 4);
  assert.equal(meshReads, 0);
  assert.deepEqual(AutoMovieKinematicsSkinKeys.choose({ ...props, motion: cut }), preview);
  assert.deepEqual(AutoMovieKinematicsSkinKeys.cut({ ...props, motion: cut }), cut);
});

test("exact exposures certify an intervening hold only within one life and without a hidden excursion", () => {
  const { motion: source, model } = foldTube();
  const { motion } = bend(source, [0, 1, 2, 3], [0, 0, 0, 0, 0, 560, -560, 0, 0, 0, 0, 0]);
  const prepared = AutoMovieGeometrySkinKeys.prepareModel(model);
  const skin = prepared.skins[0]!;
  let solves = 0;
  const counted: Skin = { ...skin, solve: (...args) => (++solves, skin.solve(...args)) };
  const answer = AutoMovieKinematicsSkinKeys.choose({
    motion: { ...motion, bodies: motion.bodies.map((body) => ({
      ...body, exists: [{ start: 0, end: 2.25 }, { start: 2.75, end: 3 }],
    })) },
    body: 0, model, prepared: { ...prepared, skins: [counted] }, interval: motion.interval,
    pictures: [3, 1, 0, 2, 2.5, 1],
  });
  assert.ok(answer.success);
  assert.equal(solves, 1);
  assert.deepEqual(answer.value[0]!.keys.map(({ second, heldUntil }) => [second, heldUntil]), [
    [0, 1], [1, undefined], [2, undefined], [3, undefined],
  ]);
});

test("a point request recovers a real contact hidden between identical pictures", (): void => {
  const { motion: source, model } = foldTube();
  // One step, 140 degrees at its midpoint, zero at either end. No rate jump.
  const end = 1 / 32, second = end / 2;
  const { motion } = bend(source, [0, end], [0, 560 / end, -560 / (end * end), 0]);
  const prepared = AutoMovieGeometrySkinKeys.prepareModel(model);
  const skin = prepared.skins[0]!;
  const props = { motion, model, prepared, body: 0 };
  const preview = AutoMovieKinematicsSkinKeys.choose({ ...props, interval: motion.interval });
  assert.ok(preview.success);
  assert.deepEqual(preview.warnings ?? [], []);
  const { keys } = preview.value[0]!;
  assert.deepEqual(keys.map((key) => key.second), [0, end]);
  assert.equal(keys[0]!.heldUntil, undefined);
  assert.deepEqual(keys[0]!.surface, keys[1]!.surface);

  const drawn = AutoMovieKinematicsSkinKeys.follow(motion.bodies[0]!.rig, model.rig!);
  const posed = drawn.pose(Float64Array.of(140));
  const exact = skin.shade(posed, skin.solve(posed));
  const start = displace(skin, keys[0]!.surface);
  const actual = displace(skin, exact);
  // The blend of equal displacements misses even the largest allowed limit.
  assert.ok(actual.some((value, i) => Math.abs(value - start[i]!) > 2 / 350));
  let solves = 0, shades = 0;
  const counted: Skin = {
    ...skin,
    solve: (...args) => (++solves, skin.solve(...args)),
    shade: (...args) => (++shades, skin.shade(...args)),
  };
  const point = AutoMovieKinematicsSkinKeys.choose({
    ...props, prepared: { ...prepared, skins: [counted] }, interval: { start: second, end: second },
  });
  assert.ok(point.success);
  assert.deepEqual(point.warnings ?? [], []);
  assert.deepEqual([solves, shades], [1, 1]);
  assert.deepEqual(point.value[0]!.keys, [{ second, surface: exact }]);
  solves = 0;
  shades = 0;
  const exposures = AutoMovieKinematicsSkinKeys.choose({
    ...props, prepared: { ...prepared, skins: [counted] }, interval: motion.interval,
    pictures: [second, 0, second, end + 1, -1],
  });
  assert.ok(exposures.success);
  assert.deepEqual(exposures.warnings ?? [], []);
  assert.deepEqual(exposures.value[0]!.keys, [keys[0], { second, surface: exact }]);
  assert.deepEqual([solves, shades], [2, 2]);
});

test("a fitted sleeve returns to the same surface and findings after a different pose", (): void => {
  const { motion, model: bare } = foldTube();
  const { model, prepared } = dressTube(bare);
  const drawn = AutoMovieKinematicsSkinKeys.follow(motion.bodies[0]!.rig, model.rig!);
  const sleeve = prepared.skins.at(-1)!;
  assert.equal(sleeve.part, "layer.sleeve");
  const read = (angle: number): IAutoMovieSkinTrack.IKey["surface"] => {
    const posed = drawn.pose(Float64Array.of(angle));
    return sleeve.shade(posed, sleeve.solve(posed));
  };
  const first = structuredClone(read(90));
  assert.notDeepEqual(read(15).shifts, first.shifts);
  assert.deepEqual(read(90), first);

  // The held pose uses the same solver with the same inputs at all 61 pictures.
  const held = bend(motion, [0, 2], [90, 0, 0, 0]).motion;
  let solves: number = 0;
  const counted: Skin = { ...sleeve, solve: (posed) => (++solves, sleeve.solve(posed)) };
  const choose = (skin: Skin) => AutoMovieKinematicsSkinKeys.choose({
    model, motion: held, body: 0, interval: held.interval, prepared: { ...prepared, skins: [skin] },
  });
  const answer = choose(counted);
  assert.ok(answer.success);
  assert.deepEqual(answer.warnings ?? [], []);
  assert.equal(solves, 1);
  assert.deepEqual(answer.value[0]!.keys, [
    { second: 0, heldUntil: 2, surface: first },
    { second: 2, surface: first },
  ]);
  solves = 0;
  const unknown = choose({ ...counted, depends: undefined });
  assert.ok(unknown.success);
  assert.equal(solves, 2);
  assert.deepEqual(unknown.value[0]!.keys, [{ second: 0, surface: first }, { second: 2, surface: first }]);
});

describe("chooseSkinKeys draws no vertex farther from its solved place than its limit, at any picture", (): void => {
  for (const [name, [times, coefficients]] of Object.entries(PATHS)) {
    test(`a tube that folds on itself, ${name}`, (): void => {
      const { motion, model } = foldTube();
      const prepared = AutoMovieGeometrySkinKeys.prepareModel(model);
      // The tube is 2 m high.
      const found = compare({ ...bend(motion, times, coefficients(140)), model, prepared, skin: prepared.skins[0]!, limit: 2 / 350 });
      if (name === "beating") assert.ok(found.control.miss > 1, JSON.stringify(found));
    });

    test(`a tube with a driven shape and a fairing, ${name}`, (): void => {
      const { motion, model: bare } = foldTube();
      const model: IAutoMovieModel = shapeTube(bare);
      const prepared = AutoMovieGeometrySkinKeys.prepareModel(model);
      const found = compare({ ...bend(motion, times, coefficients(120)), model, prepared, skin: prepared.skins[0]!, limit: 2 / 350 });
      if (name !== "beating") assert.ok(found.solves < found.pictures, JSON.stringify(found));
    });

    test(`a sleeve that the cloth solver settles on the tube, ${name}`, (): void => {
      const { motion, model: bare } = foldTube();
      const { model, prepared } = dressTube(bare);
      // The sleeve is 1 m long.
      const found = compare({ ...bend(motion, times, coefficients(90)), model, prepared, skin: prepared.skins.at(-1)!, limit: 1 / 350 });
      if (name === "corner") assert.ok(found.control.miss > 1, JSON.stringify(found));
    });
  }
});
