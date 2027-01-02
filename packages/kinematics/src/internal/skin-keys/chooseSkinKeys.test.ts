import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieRig,
  IAutoMovieSkinTrack,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsSkinKeys } from "../../services/AutoMovieKinematicsSkinKeys";
import { AutoMovieKinematicsTieCarrying } from "../../services/AutoMovieKinematicsTieCarrying";
import { dressTube } from "../test/dressTube";
import { foldTube } from "../test/foldTube";
import { stageOne } from "../test/stageOne";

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

/** The vertex that lies farthest from the blend of two surfaces, in limits. */
function farthestMiss(
  from: Float64Array,
  to: Float64Array,
  share: number,
  solved: Float64Array,
  limit: number,
): { readonly miss: number; readonly vertex: number } {
  let miss: number = 0;
  let vertex: number = -1;
  for (let at: number = 0; at < solved.length; at += 3) {
    const distance: number = Math.hypot(
      (1 - share) * from[at]! + share * to[at]! - solved[at]!,
      (1 - share) * from[at + 1]! + share * to[at + 1]! - solved[at + 1]!,
      (1 - share) * from[at + 2]! + share * to[at + 2]! - solved[at + 2]!,
    ) / limit;
    assert.ok(distance >= 0, `invalid distance at vertex ${at / 3}`);
    if (distance > miss) {
      miss = distance;
      vertex = at / 3;
    }
  }
  return { miss, vertex };
}

/**
 * Compare the chosen keys of one skin with a solve of its own at every picture
 * and half-picture (or at explicit sample picture indices for slow real skins).
 *
 * @param bendAt The bend of the tube at a second, degrees.
 * @param limit How far a vertex may be off, metres.
 * @param samplePictures Optional subset of picture indices `[0..pictures]` to verify.
 */
function compare(
  { motion, model, prepared, skin, bendAt, limit, samplePictures }: {
    readonly motion: IAutoMovieStagedMotion;
    readonly model: IAutoMovieModel;
    readonly prepared: AutoMovieGeometrySkinKeys.IModel;
    readonly skin: Skin;
    readonly bendAt: (second: number) => number;
    readonly limit: number;
    readonly samplePictures?: readonly number[];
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
  const cache: Map<number, Float64Array> = new Map();
  const solveAt = (second: number): Float64Array => {
    const known = cache.get(second);
    if (known !== undefined) return known;
    const place: Float64Array = displace(skin, skin.solve(drawn.pose(Float64Array.of(bendAt(second)))));
    cache.set(second, place);
    return place;
  };
  const chosenAt = (second: number, solved: Float64Array) => {
    const next: number = Math.max(1, keys.findIndex((key) => key.second >= second));
    const [from, to] = [keys[next - 1]!.second, keys[next]!.second];
    return { ...farthestMiss(places[next - 1]!, places[next]!, (second - from) / (to - from), solved, limit), second };
  };
  const checked: readonly number[] = samplePictures ?? Array.from({ length: pictures + 1 }, (_, picture) => picture);
  const solvedPictures: readonly { readonly picture: number; readonly second: number; readonly solved: Float64Array }[] =
    checked.map((picture) => {
      const second: number = secondAt(picture);
      return { picture, second, solved: solveAt(second) };
    });
  const still: Float64Array = new Float64Array(solvedPictures[0]!.solved.length);
  const moved: number = limit * Math.max(...solvedPictures.map(({ solved }) => farthestMiss(still, still, 0, solved, limit).miss));
  const worse = <T extends { readonly miss: number }>(a: T, b: T): T => b.miss > a.miss ? b : a;
  const worst = solvedPictures.map(({ second, solved }) => chosenAt(second, solved)).reduce(worse);
  // Half of the way between two pictures, where a solve of every picture blends too.
  const halfIndices: readonly number[] = checked.filter((picture) => picture < pictures);
  const halves = halfIndices.map((picture) => {
    const fromSecond: number = secondAt(picture);
    const toSecond: number = secondAt(picture + 1);
    const second: number = (fromSecond + toSecond) / 2;
    const solved: Float64Array = solveAt(second);
    return {
      chosen: chosenAt(second, solved),
      control: { ...farthestMiss(solveAt(fromSecond), solveAt(toSecond), 0.5, solved, limit), second },
    };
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
    ...worst, between, control, solves, keys: keys.length, pictures: pictures + 1,
    fallback: warnings[0]?.value ?? 0, distinctBends: new Set(bends).size, bends,
  };
  assert.ok(moved > limit, "the rest surface alone would fail");
  assert.ok(worst.miss <= 1 && between.miss <= 1, JSON.stringify(result));
  return result;
}

/** A motion of one bend that `foldTube` or `syntheticHinge` stages, by cubics that each last as long as given. */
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

/**
 * Small 9-vertex hinged rig and mesh prepared once for fast closed-form analytic skin tests.
 *
 * Each link has lever >= height / 2, so `lever * LEVER_SHARE >= height / 100 > height / 350`,
 * fixing every vertex's miss limit at `height * SIZE_SHARE = height / 350`.
 */
function syntheticHinge(height: number, partId: string = "synthetic") {
  const radius: number = 0.2;
  const positions: number[] = [];
  const normals: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  const indices: number[] = [];
  for (let ring: number = 0; ring < 3; ++ring) {
    const y: number = (height * ring) / 2;
    const child: number = ring === 0 ? 0 : ring === 1 ? 0.5 : 1;
    for (let side: number = 0; side < 3; ++side) {
      const angle: number = (2 * Math.PI * side) / 3;
      positions.push(radius * Math.cos(angle), y, radius * Math.sin(angle));
      normals.push(Math.cos(angle), 0, Math.sin(angle));
      boneIndices.push(0, 1, 0, 0);
      weights.push(1 - child, child, 0, 0);
      if (ring === 2) continue;
      const a: number = ring * 3 + side;
      const b: number = ring * 3 + ((side + 1) % 3);
      indices.push(a, a + 3, b, b, a + 3, b + 3);
    }
  }
  const joints: IAutoMovieRig["joints"] = [{
    id: "fold", parent: "lower", child: "upper",
    frame: { position: { x: 0, y: height / 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] },
  }];
  const model: IAutoMovieModel = {
    id: partId, name: partId, origin: "generated", materials: [], asset: null, body: null,
    rig: {
      rig: {
        type: "rig", id: partId, joints,
        links: ["lower", "upper"].map((id) => ({ id, mass: null, solids: [] })),
      },
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    parts: [{
      id: partId, name: partId, material: null, attachedBone: null, transform: null,
      geometry: {
        type: "mesh",
        mesh: {
          positions, normals, uvs: null, indices,
          skin: {
            joints: ["lower", "upper"], boneIndices, weights, method: "dual-quaternion",
            correctives: { moved: [3, 4, 5], folds: [] },
          },
        },
      },
    }],
  };
  const prepared = AutoMovieGeometrySkinKeys.prepareModel(model);
  const motion = stageOne({ links: ["lower", "upper"], joints }, [{ times: [0, 1, 2], coefficients: [0, 140, 0, 0, 140, -140, 0, 0] }]);
  return { model, motion, prepared, base: prepared.skins[0]! };
}

/** Build a solved surface from closed-form vertex shift and/or corrective offsets. */
function analyticSurface(
  { shift = 0, corrected }: { readonly shift?: number; readonly corrected?: readonly [number, number, number] },
): AutoMovieGeometrySkinKeys.ISurface {
  const hasShift: boolean = shift !== 0;
  const hasCorrected: boolean = corrected !== undefined && (corrected[0] !== 0 || corrected[1] !== 0 || corrected[2] !== 0);
  return {
    corrected: hasCorrected ? Float32Array.of(corrected![0], corrected![1], corrected![2], 0, 0, 0, 0, 0, 0) : new Float32Array(0),
    unit: hasCorrected ? 1 : 0,
    shading: new Float32Array(0),
    offsets: null,
    vertices: hasShift ? Int32Array.of(3) : new Int32Array(0),
    shifts: hasShift ? Float64Array.of(shift, 0, 0) : new Float64Array(0),
    shaded: new Int32Array(0),
    turns: new Float32Array(0),
    regions: hasShift ? 1 : 0,
  };
}

/** Piecewise-linear morph target curve matching `shapeTube` (40 -> 0, 60 -> 1, 70 -> 0.3, 100 -> 0.6). */
function bulgeWeight(angle: number): number {
  if (angle <= 40) return 0;
  if (angle <= 60) return (angle - 40) / 20;
  if (angle <= 70) return 1 - 0.7 * ((angle - 60) / 10);
  if (angle <= 100) return 0.3 + 0.3 * ((angle - 70) / 30);
  return 0.6;
}

/** Smooth fairing gain turning on between 17.2 deg (0.3 rad) and 68.8 deg (1.2 rad). */
function fairingGain(angle: number): number {
  const radians: number = (angle * Math.PI) / 180;
  const u: number = Math.min(1, Math.max(0, (radians - 0.3) / 0.9));
  return u * u * (3 - 2 * u);
}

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

/** Lazily cached real-skin fixtures so HRBF and cloth setup run at most once per suite. */
let cachedFold: {
  readonly model: IAutoMovieModel;
  readonly motion: IAutoMovieStagedMotion;
  readonly prepared: AutoMovieGeometrySkinKeys.IModel;
} | undefined;

function getFoldTube() {
  if (cachedFold === undefined) {
    const { model, motion } = foldTube();
    cachedFold = { model, motion, prepared: AutoMovieGeometrySkinKeys.prepareModel(model) };
  }
  return cachedFold;
}

let cachedShape: {
  readonly model: IAutoMovieModel;
  readonly motion: IAutoMovieStagedMotion;
  readonly prepared: AutoMovieGeometrySkinKeys.IModel;
} | undefined;

function getShapeTube() {
  if (cachedShape === undefined) {
    const { model: bare, motion } = getFoldTube();
    const model: IAutoMovieModel = shapeTube(bare);
    cachedShape = { model, motion, prepared: AutoMovieGeometrySkinKeys.prepareModel(model) };
  }
  return cachedShape;
}

let cachedDress: {
  readonly model: IAutoMovieModel;
  readonly motion: IAutoMovieStagedMotion;
  readonly prepared: AutoMovieGeometrySkinKeys.IModel;
} | undefined;

function getDressTube() {
  if (cachedDress === undefined) {
    const { model: bare, motion } = getFoldTube();
    const { model, prepared } = dressTube(bare);
    cachedDress = { model, motion, prepared };
  }
  return cachedDress;
}

test("a smooth stop keeps the whole certified hold between two moving pieces", () => {
  const { motion: source, model, prepared, base } = syntheticHinge(2, "smooth-stop");
  const skin: Skin = {
    ...base,
    signals: undefined,
    solve: (posed) => analyticSurface({ shift: 0.01 * posed.values[0]! }),
  };
  const { motion } = bend(source, [0, 1, 2, 3], [
    0, 0, 3, -2, 1, 0, 0, 0, 1, 0, -3, 2,
  ]);
  const answer = AutoMovieKinematicsSkinKeys.choose({
    motion, body: 0, model, prepared: { ...prepared, skins: [skin] }, interval: motion.interval,
  });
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
  const { motion: source, model, prepared, base } = syntheticHinge(2, "cut-basis");
  const skin: Skin = {
    ...base,
    signals: undefined,
    solve: (posed) => analyticSurface({ shift: 0.001 * posed.values[0]! }),
  };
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
  const preparedSkin = { ...prepared, skins: [skin] };
  assert.deepEqual(AutoMovieKinematicsSkinKeys.choose({ ...props, model, prepared: preparedSkin, motion: cut, pictures }),
    AutoMovieKinematicsSkinKeys.choose({ ...props, model, prepared: preparedSkin, pictures }));
});

test("a skin cut at a repeated jump keeps the rise and the final terminal on their own sides", () => {
  const { motion: source } = syntheticHinge(2);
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
  const { motion: source } = syntheticHinge(2);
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
  const { motion: source, model, prepared, base } = syntheticHinge(2, "terminal-jump");
  const { motion } = bend(source, [0, 1], [0, 0, 0, 0]);
  const [curve, ...rest] = motion.curves;
  const skin: Skin = {
    ...base,
    signals: undefined,
    solve: (posed) => analyticSurface({ shift: 0.001 * posed.values[0]! }),
  };
  const drawn = AutoMovieKinematicsSkinKeys.follow(motion.bodies[0]!.rig, model.rig!);
  const surfaces = [0, 140].map((angle) => {
    const posed = drawn.pose(Float64Array.of(angle));
    return skin.shade(posed, skin.solve(posed));
  });
  const changed = { ...curve!, times: Float64Array.of(0, 0.5), terminal: Float64Array.of(140) };
  const answer = AutoMovieKinematicsSkinKeys.choose({
    motion: { ...motion, curves: [changed, ...rest] }, body: 0, model,
    prepared: { ...prepared, skins: [skin] }, interval: motion.interval,
  });
  assert.ok(answer.success);
  const { keys } = answer.value[0]!;
  assert.deepEqual(keys.map(({ second }) => second), [0, 0.5, 0.5, 1]);
  assert.deepEqual(keys.map(({ heldUntil }) => heldUntil), [0.5, undefined, 1, undefined]);
  assert.deepEqual(keys.map(({ surface }) => surface), [surfaces[0], surfaces[0], surfaces[1], surfaces[1]]);
  assert.deepEqual(answer.warnings ?? [], []);
});

test("exact exposures keep the outgoing pose at a window end on a jump", () => {
  const { motion: source, model, prepared, base } = syntheticHinge(2, "exact-jump");
  const { motion } = bend(source, [0, 1, 2], [0, 0, 0, 0, 140, 0, 0, 0]);
  const skin: Skin = {
    ...base,
    signals: undefined,
    solve: (posed) => analyticSurface({ shift: 0.001 * posed.values[0]! }),
  };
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
  const preparedSkin = { ...prepared, skins: [skin] };
  const props = { motion, model, prepared: preparedSkin, body: 0, interval: { start: 0.25, end: 1 } };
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
  const { motion: source, model, prepared, base } = syntheticHinge(2, "exact-life");
  const { motion } = bend(source, [0, 1, 2, 3], [0, 0, 0, 0, 0, 560, -560, 0, 0, 0, 0, 0]);
  let solves = 0;
  const counted: Skin = {
    ...base,
    signals: undefined,
    solve: (posed) => (++solves, analyticSurface({ shift: 0.001 * posed.values[0]! })),
  };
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
  const { motion: source, model, prepared } = getFoldTube();
  // One step, 140 degrees at its midpoint, zero at either end. No rate jump.
  const end = 1 / 32, second = end / 2;
  const { motion } = bend(source, [0, end], [0, 560 / end, -560 / (end * end), 0]);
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

describe("chooseSkinKeys algorithmic guarantees on analytic skins", (): void => {
  const tube = syntheticHinge(2, "analytic-tube");
  const sleeve = syntheticHinge(1, "analytic-sleeve");

  const contactSkin: Skin = {
    ...tube.base,
    part: "analytic-contact",
    signals: (posed) => Float64Array.of(Math.max(0, posed.values[0]! - 75)),
    solve: (posed) => {
      const penetration: number = Math.max(0, posed.values[0]! - 75);
      return analyticSurface({ shift: 0.0004 * penetration * Math.sqrt(penetration) });
    },
  };

  const shapeSkin: Skin = {
    ...tube.base,
    part: "analytic-shape",
    signals: (posed) => Float64Array.of(fairingGain(posed.values[0]!), bulgeWeight(posed.values[0]!)),
    solve: (posed) => {
      const angle: number = posed.values[0]!;
      return analyticSurface({ corrected: [0.02 * fairingGain(angle), 0, 0.005 * bulgeWeight(angle)] });
    },
  };

  const sleeveSkin: Skin = {
    ...sleeve.base,
    part: "layer.analytic-sleeve",
    prepared: undefined,
    signals: (posed) => Float64Array.of(Math.max(0, posed.values[0]! - 46)),
    solve: (posed) => {
      const angle: number = posed.values[0]!;
      return analyticSurface({ shift: 0.01 * Math.max(0, angle - 46) + 0.0005 * angle });
    },
  };

  test("a dressed skin with known inputs reuses a held pose and falls back when inputs are unknown", (): void => {
    const held = bend(sleeve.motion, [0, 2], [90, 0, 0, 0]).motion;
    const drawn = AutoMovieKinematicsSkinKeys.follow(held.bodies[0]!.rig, sleeve.model.rig!);
    const posed = drawn.pose(Float64Array.of(90));
    const expected = sleeveSkin.shade(posed, sleeveSkin.solve(posed));
    let solves: number = 0;
    const counted: Skin = { ...sleeveSkin, solve: (p) => (++solves, sleeveSkin.solve(p)) };
    const choose = (skin: Skin) => AutoMovieKinematicsSkinKeys.choose({
      model: sleeve.model, motion: held, body: 0, interval: held.interval,
      prepared: { ...sleeve.prepared, skins: [skin] },
    });
    const known = choose(counted);
    assert.ok(known.success);
    assert.deepEqual(known.warnings ?? [], []);
    assert.equal(solves, 1);
    assert.deepEqual(known.value[0]!.keys, [
      { second: 0, heldUntil: 2, surface: expected },
      { second: 2, surface: expected },
    ]);
    solves = 0;
    const unknown = choose({ ...counted, depends: undefined });
    assert.ok(unknown.success);
    assert.equal(solves, 2);
    assert.deepEqual(unknown.value[0]!.keys, [
      { second: 0, surface: expected },
      { second: 2, surface: expected },
    ]);
  });

  test("spatial approximation keeps a span just below and at the limit, splits one just above it, and saves solves on retracing", (): void => {
    const limit: number = 2 / 350;
    // Eight frames [0, 8/30]: bend runs 0 -> 8 linearly. Selection probes ends (0, 8), middle (4),
    // and quarters (2, 6), all zero. The fallback checks unproven pose 1 against the exact limit.
    const eightSteps = bend(tube.motion, [0, 8 * STEP], [0, 1 / STEP, 0, 0]);
    const runAt = (amplitude: number) => {
      const skin: Skin = {
        ...tube.base,
        signals: undefined,
        solve: (posed) => {
          const angle: number = posed.values[0]!;
          return analyticSurface({ shift: Math.abs(angle - 1) < 0.25 ? amplitude : 0 });
        },
      };
      const answer = AutoMovieKinematicsSkinKeys.choose({
        motion: eightSteps.motion, body: 0, model: tube.model,
        prepared: { ...tube.prepared, skins: [skin] }, interval: eightSteps.motion.interval,
      });
      assert.ok(answer.success);
      const keys = answer.value[0]!.keys;
      const drawn = AutoMovieKinematicsSkinKeys.follow(eightSteps.motion.bodies[0]!.rig, tube.model.rig!);
      const poseOneSolved = displace(skin, skin.solve(drawn.pose(Float64Array.of(1))));
      const next = Math.max(1, keys.findIndex((key) => key.second >= STEP));
      const [from, to] = [keys[next - 1]!, keys[next]!];
      const share = (STEP - from.second) / (to.second - from.second);
      const missAtOne = farthestMiss(displace(skin, from.surface), displace(skin, to.surface), share, poseOneSolved, limit).miss;
      return { keys, missAtOne };
    };

    const below = runAt(0.95 * limit);
    assert.equal(below.keys.length, 2);
    assert.ok(below.missAtOne > 0.9 && below.missAtOne <= 1, `expected nonzero miss <= 1, got ${below.missAtOne}`);

    const atLimit = runAt(limit);
    assert.equal(atLimit.keys.length, 2);
    assert.ok(Math.abs(atLimit.missAtOne - 1) <= 1e-12, `expected miss === 1, got ${atLimit.missAtOne}`);

    const above = runAt(1.05 * limit);
    assert.ok(above.keys.length > 2, `expected split keys, got ${above.keys.length}`);
    assert.ok(above.keys.some(({ second }) => Math.abs(second - STEP) <= 1e-12));
    assert.ok(above.missAtOne <= 1e-12, `expected exact key at STEP, got ${above.missAtOne}`);

    // Work-count guard on retraced corner: declared dependencies save solves vs unknown-dependency control.
    const [times, coefficients] = PATHS.corner!;
    const retraced = bend(tube.motion, times, coefficients(120));
    const optimized = compare({ ...retraced, model: tube.model, prepared: tube.prepared, skin: shapeSkin, limit });
    const control = compare({
      ...retraced, model: tube.model, prepared: tube.prepared,
      skin: { ...shapeSkin, depends: undefined }, limit,
    });
    assert.ok(optimized.solves < optimized.pictures, JSON.stringify(optimized));
    assert.ok(optimized.solves < control.solves, `expected ${optimized.solves} < ${control.solves}`);
    assert.ok(control.solves >= control.pictures, JSON.stringify(control));
  });

  describe("chooseSkinKeys draws no vertex farther from its solved place than its limit, at any picture", (): void => {
    for (const [name, [times, coefficients]] of Object.entries(PATHS)) {
      test(`analytic contact onset, ${name}`, (): void => {
        const found = compare({
          ...bend(tube.motion, times, coefficients(140)),
          model: tube.model, prepared: tube.prepared, skin: contactSkin, limit: 2 / 350,
        });
        if (name === "beating") assert.ok(found.control.miss > 1, JSON.stringify(found));
      });

      test(`analytic driven shape and fairing, ${name}`, (): void => {
        const found = compare({
          ...bend(tube.motion, times, coefficients(120)),
          model: tube.model, prepared: tube.prepared, skin: shapeSkin, limit: 2 / 350,
        });
        if (name !== "beating") assert.ok(found.solves < found.pictures, JSON.stringify(found));
      });

      test(`analytic dressed sleeve, ${name}`, (): void => {
        const found = compare({
          ...bend(sleeve.motion, times, coefficients(90)),
          model: sleeve.model, prepared: sleeve.prepared, skin: sleeveSkin, limit: 1 / 350,
        });
        if (name === "corner") assert.ok(found.control.miss > 1, JSON.stringify(found));
      });
    }
  });
});

describe("chooseSkinKeys integrates with prepared geometry and cloth skins", (): void => {
  test("a real folding tube stays within its limit on beating where frame-only sampling misses", (): void => {
    const { motion, model, prepared } = getFoldTube();
    const [times, coefficients] = PATHS.beating!;
    // First beat [0..10] covers onset, peak contact (picture 10), and the steep ramp midpoints.
    const found = compare({
      ...bend(motion, times, coefficients(140)),
      model, prepared, skin: prepared.skins[0]!, limit: 2 / 350,
      samplePictures: [0, 4, 5, 6, 7, 8, 9, 10, 30, 60],
    });
    assert.ok(found.control.miss > 1, JSON.stringify(found));
  });

  test("a real tube with a driven shape and fairing stays within its limit and saves solves on smooth", (): void => {
    const { motion, model, prepared } = getShapeTube();
    const [times, coefficients] = PATHS.smooth!;
    const found = compare({
      ...bend(motion, times, coefficients(120)),
      model, prepared, skin: prepared.skins[0]!, limit: 2 / 350,
      samplePictures: [0, 10, 14, 15, 16, 20, 30, 45, 60],
    });
    assert.ok(found.solves < found.pictures, JSON.stringify(found));
  });

  test("a fitted sleeve repeats deterministically across poses and integrates with chooseSkinKeys", (): void => {
    const { motion, model, prepared } = getDressTube();
    const sleeve = prepared.skins.at(-1)!;
    assert.equal(sleeve.part, "layer.sleeve");

    // Held pose at 90 degrees solves once, certifies the hold, and shows real cloth displacement.
    const held = bend(motion, [0, 2], [90, 0, 0, 0]).motion;
    let solves: number = 0;
    const counted: Skin = { ...sleeve, solve: (posed) => (++solves, sleeve.solve(posed)) };
    const heldAnswer = AutoMovieKinematicsSkinKeys.choose({
      model, motion: held, body: 0, interval: held.interval, prepared: { ...prepared, skins: [counted] },
    });
    assert.ok(heldAnswer.success);
    assert.deepEqual(heldAnswer.warnings ?? [], []);
    assert.equal(solves, 1);
    const first = structuredClone(heldAnswer.value[0]!.keys[0]!.surface);
    assert.deepEqual(heldAnswer.value[0]!.keys, [
      { second: 0, heldUntil: 2, surface: first },
      { second: 2, surface: first },
    ]);
    const limit: number = 1 / 350;
    const firstPlace = displace(sleeve, first);
    const still = new Float64Array(firstPlace.length);
    assert.ok(limit * farthestMiss(still, still, 0, firstPlace, limit).miss > limit, "the rest surface alone would fail");

    // Moving one-step span from 15 to 90 degrees solves 15 first (different shifts), then 90 (bit-for-bit identical to first).
    solves = 0;
    const moving = bend(motion, [0, STEP], [15, 75 / STEP, 0, 0]);
    const movingAnswer = AutoMovieKinematicsSkinKeys.choose({
      model, motion: moving.motion, body: 0, interval: moving.motion.interval,
      prepared: { ...prepared, skins: [counted] },
    });
    assert.ok(movingAnswer.success);
    assert.deepEqual(movingAnswer.warnings ?? [], []);
    assert.equal(solves, 2);
    const { keys } = movingAnswer.value[0]!;
    assert.deepEqual(keys.map(({ second, heldUntil }) => [second, heldUntil]), [
      [0, undefined], [STEP, undefined],
    ]);
    assert.notDeepEqual(keys[0]!.surface.shifts, first.shifts);
    assert.deepEqual(keys[1]!.surface, first);
  });
});
