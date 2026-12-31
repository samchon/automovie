import { AutoMovieCompilerModel } from "@automovie/compiler";
import {
  AutoMovieGeometryGarmentPlacement,
  AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometryPlanarHull,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentFabric,
  IAutoMovieCompilerFinding,
  IAutoMovieDressingSurface,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieHumanUnderwear,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { assertGarmentFields } from "../../internal/test/archetypes/assertGarmentFields";
import { assertGarmentTranslation } from "../../internal/test/archetypes/assertGarmentTranslation";
import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { measureGarmentGirth } from "../../internal/test/archetypes/measureGarmentGirth";
import { AutoMovieArchetypeDressing } from "../../primitives/garment/AutoMovieArchetypeDressing";
import { AutoMovieArchetypeGarmentDraft } from "../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../primitives/garment/AutoMovieArchetypeGarmentSeam";


import { AutoMovieArchetypeUnderwear } from "./AutoMovieArchetypeUnderwear";

const FABRIC: IAutoMovieGarmentFabric = {
  id: "knit",
  density: 0.2,
  thickness: 0.001,
  warp: 600,
  weft: 400,
  shear: 50,
  bending: 0.0001,
  damping: 0,
  friction: 0.5,
};

/**
 * Levels in metres of the bust and of the high point of the shoulder. They follow from `hpsToBust` and
 * `hpsToWaistBack`, laid over the sections of `measured` in straight lines.
 */
const LEVELS = { bust: 1.1186, high: 1.3602 } as const;

/** Points round one section, the left side first. Its level falls by so much at the sides, in front and behind. */
function oval(width: number, depth: number, y: number, { x = 0, side = 0, front = 0, back = 0 } = {}): AutoMovieVector3Tuple[] {
  return Array.from({ length: 32 }, (_, i): AutoMovieVector3Tuple => {
    const [aside, ahead] = [AutoMovieGeometryMath.cos(Math.PI * i / 16), AutoMovieGeometryMath.sin(Math.PI * i / 16)];
    return [x + width * aside, y - side * aside * aside - (ahead > 0 ? front : back) * ahead * ahead, depth * ahead];
  });
}

/** An oval of a stated girth, whose depth is a share of its width. */
function taped(girth: number, share: number, y: number, more?: Parameters<typeof oval>[3]): AutoMovieVector3Tuple[] {
  const width: number = girth / oval(1, share, 0).reduce((sum, [x, , z], i, ring) => {
    const next = ring[(i + 1) % ring.length]!;
    return sum + AutoMovieGeometryMath.hypot(next[0] - x, next[2] - z);
  }, 0);
  return oval(width, share * width, y, more);
}

/** A closed loft that runs straight from each section to the next, with `detail` as the metres of its cells. */
function limb(
  name: string, sections: readonly AutoMovieVector3Tuple[][], start: AutoMovieVector3Tuple, end: AutoMovieVector3Tuple, detail = 0.02,
): AutoMovieGeometryLoftAssembly.IPart {
  const rows = sections.flatMap((to, i) => Array.from({ length: i && 6 }, (_, k) => to.map((point, j): AutoMovieVector3Tuple => {
    const from = sections[i - 1]![j]!;
    const at = (axis: 0 | 1 | 2): number => from[axis] + (k + 1) / 6 * (point[axis] - from[axis]);
    return [at(0), at(1), at(2)];
  })));
  return { type: "part", name, sketch: { rows: [sections[0]!, ...rows], start, end, detail } };
}

/**
 * A stand with two legs, made from the measures that the garments are cut by. The case "the stand has the
 * measures that it is made from" reads them off its surface.
 *
 * The seat is a tape round both legs, which is as long as one of them and twice the way between their middles more. The
 * trunk narrows from the hips straight to the crotch, which lies as deep as the cross seam reaches.
 *
 * No measure states these figures. Each is a design choice: how far the neckline falls in front and behind, the depth of
 * the shoulders and how far they fall there, a leg 1.18 times as deep as it is wide, the 2 cm between the legs at the
 * seat, how each leg ends inside the trunk, the arms, and the ends of the neck and the legs.
 *
 * @param share Depth of the trunk's sections as a share of their width, which no measure states.
 * @param arms Add two arms that hang aside, under which cloth can catch.
 */
function measured(share: number, arms = false): IAutoMovieDressingSurface {
  const { waist, hips, seat, upperLeg, chest, neck, shoulderToShoulder, shoulderSlopeFront, ...down } = MEASURES;
  const base: number = WAIST.y;
  const [low, thigh]: number[] = [base - down.waistToSeat, base - down.waistToUpperLeg];
  const [middle, hip] = [taped(waist, share, base), taped(hips, share, base - down.waistToHips)];
  const collar = taped(neck, 1, LEVELS.high, { front: 0.072, back: 0.02 });
  const tip: number = shoulderToShoulder / 2;
  const side: number = (tip - collar[0]![0]) * AutoMovieGeometryMath.tan(AutoMovieGeometryMath.radians(shoulderSlopeFront));
  // Half of the cross seam runs down to the hips, and what is left of it is the slope to the crotch.
  const [, , near] = middle[8]!;
  const [, level, far] = hip[8]!;
  const slope: number = down.crossSeam / 2 - AutoMovieGeometryMath.hypot(base - level, far - near);
  const crotch: number = level - Math.sqrt(slope * slope - far * far);
  const wedge = hip.map(([x, y, z]): AutoMovieVector3Tuple => [x / 10, crotch + (y - crotch) / 10, z / 10]);
  const trunk = [
    wedge, hip, middle, taped(chest, share, LEVELS.bust),
    oval(tip, 0.09, LEVELS.high, { side, front: 0.1, back: 0.05 }), collar, taped(neck, 1, 1.55),
  ];
  const wide: number = taped(1, 1.18, 0)[0]![0];
  const around: number = (seat - 4 * 0.01) / (1 + 4 * wide);
  const x: number = around * wide + 0.01;
  const { positions, indices } = AutoMovieGeometryLoftAssembly.mesh({ type: "union", radius: 0.005, children: [
    limb("trunk", trunk, [0, crotch, 0], [0, 1.6, 0]),
    ...[x, -x].map((x) => limb("leg", [
      ...[0.42, thigh!].map((y) => taped(upperLeg, 1.18, y, { x })),
      // The seat keeps its girth over the breadth of a tape. From there each leg narrows into the trunk.
      ...[low! - 0.01, low! + 0.01].map((y) => taped(around, 1.18, y, { x })),
      oval(hip[0]![0] - Math.abs(x) - 0.015, 0.075, level, { x }),
      // The 2 cm between the legs stay open where half the diagonal of a cell is shorter than half of them.
    ], [x, 0.4, 0], [x, level + 0.02, 0], 0.011)),
    ...(arms ? [1, -1].map((to) => limb("arm", [0.95, LEVELS.high - side - 0.01].map((y) =>
      oval(0.061, 0.05, y, { x: to * (tip - 0.045 + 0.9 * (LEVELS.high - side - y)) })),
    [to * (tip - 0.045 + 0.9 * (LEVELS.high - side - 0.93)), 0.93, 0], [to * (tip - 0.045), LEVELS.high - side, 0])) : []),
  ] });
  const at = (y: number, x: number = 0) => ({ x, y, z: 0 });
  const ring = (points: readonly AutoMovieVector3Tuple[], bottom: number, top: number, x?: number) => ({
    points: points.map(([x, y, z]) => ({ x, y, z })), line: [at(bottom, x), at(top, x)], front: { x: 0, y: 0, z: 1 },
  });
  return {
    type: "surface", positions, indices,
    sections: {
      waist: at(base), hips: at(level), bust: at(LEVELS.bust), neck: at(1.5),
      left: at(thigh!, x), right: at(thigh!, -x), channel: at(thigh!),
    },
    rings: {
      trunk: ring(hip, low!, 1.6),
      left: ring(taped(upperLeg, 1.18, thigh!, { x }), 0.4, low!, x),
      right: ring(taped(upperLeg, 1.18, thigh!, { x: -x }), 0.4, low!, -x),
    },
    joints: {
      leftUpperLeg: at(0.9, x), rightUpperLeg: at(0.9, -x), leftLowerLeg: at(0.45, x), rightLowerLeg: at(0.45, -x),
      leftUpperArm: at(LEVELS.high - side, tip), rightUpperArm: at(LEVELS.high - side, -tip),
    },
  };
}

/** The lines in which a surface cuts a plane across one axis, as pairs of the two coordinates that the plane keeps. */
function cutsAt({ positions, indices }: IAutoMovieDressingSurface, across: "x" | "y", value: number): [[number, number], [number, number]][] {
  const [fixed, one, other] = across === "x" ? [0, 1, 2] as const : [1, 0, 2] as const;
  return Array.from({ length: indices.length / 3 }, (_, face) => [0, 1, 2].flatMap((k): [number, number][] => {
    const [a, b] = [3 * indices[3 * face + k]!, 3 * indices[3 * face + (k + 1) % 3]!];
    const [from, to] = [positions[a + fixed]!, positions[b + fixed]!];
    if (from > value === to > value) return [];
    const share: number = (value - from) / (to - from);
    const at = (axis: number): number => positions[a + axis]! + share * (positions[b + axis]! - positions[a + axis]!);
    return [[at(one), at(other)]];
  })).filter((cut): cut is [[number, number], [number, number]] => cut.length === 2);
}

/** The share of a line that lies above zero, from the heights of its ends. */
function above(a: number, b: number): number {
  return a === b ? Number(a > 0) : Math.min(1, Math.max(0, Math.max(a, b) / Math.abs(a - b)));
}

/** Metres along the middle of the skin from the crotch up to a level, before or behind. */
function crossSeam(skin: IAutoMovieDressingSurface, ahead: 1 | -1, level: number = WAIST.y): number {
  return cutsAt(skin, "x", 0).reduce((sum, [[y, z], [v, w]]) =>
    sum + AutoMovieGeometryMath.hypot(v - y, w - z) * above(ahead * z, ahead * w) * above(level - y, level - v), 0);
}

/** A neutral cylindrical trunk with the limb landmarks underwear reads. It has no shoulders to carry a bra. */
function wearer(halfWidth: number = 0.135): IAutoMovieDressingSurface {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= 120; ++row)
    for (let column = 0; column < 32; ++column) {
      const angle: number = (Math.PI * column) / 16;
      positions.push(
        halfWidth * AutoMovieGeometryMath.cos(angle),
        (40 + row) / 100,
        0.135 * AutoMovieGeometryMath.sin(angle),
      );
      if (row === 120) continue;
      const a: number = row * 32 + column;
      const b: number = row * 32 + ((column + 1) % 32);
      indices.push(a, a + 32, b, b, a + 32, b + 32);
    }
  const bottom: number = positions.length / 3;
  positions.push(0, 0.4, 0);
  const top: number = positions.length / 3;
  positions.push(0, 1.6, 0);
  for (let column = 0; column < 32; ++column) {
    const next: number = (column + 1) % 32;
    indices.push(bottom, column, next);
    indices.push(top, 120 * 32 + next, 120 * 32 + column);
  }
  return {
    type: "surface",
    sections: { waist: { x: 0, y: 1, z: 0 } },
    positions: Float64Array.from(positions),
    indices: Uint32Array.from(indices),
    joints: {
      leftUpperLeg: { x: 0.09, y: 0.9, z: 0 },
      rightUpperLeg: { x: -0.09, y: 0.9, z: 0 },
      leftLowerLeg: { x: 0.09, y: 0.45, z: 0 },
      rightLowerLeg: { x: -0.09, y: 0.45, z: 0 },
      leftUpperArm: { x: 0.18, y: 1.45, z: 0 },
      rightUpperArm: { x: -0.18, y: 1.45, z: 0 },
    },
  };
}

const MEASURES = {
  waist: 0.76,
  hips: 0.96,
  seat: 1.0,
  upperLeg: 0.55,
  chest: 1.0,
  neck: 0.38,
  shoulderToShoulder: 0.42,
  shoulderSlopeFront: 20,
  shoulderSlopeBack: 20,
  hpsToBust: 0.28,
  hpsToWaistFront: 0.405,
  hpsToWaistBack: 0.42,
  waistToArmpit: 0.2,
  waistToHips: 0.2,
  waistToSeat: 0.25,
  waistToUpperLeg: 0.3,
  crossSeam: 0.7,
  crossSeamFront: 0.35,
};

/** The middle of the waist, on which every set here is placed. */
const WAIST: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

const PARAMS: AutoMovieArchetypeUnderwear.IParams = {
  measures: { ...MEASURES, waistToUnderbust: "block" },
  support: {
    at: WAIST,
    fabric: FABRIC,
    clearance: 0.002,
    stretch: 0.5,
  },
  segments: 8,
  allowance: 0.006,
  spacing: 0.06,
};

/** The close cut in a soft knit, whose triangles are shorter than twice its bending length. */
const WORN: AutoMovieArchetypeUnderwear.IParams = {
  ...PARAMS,
  fit: "close",
  support: {
    ...PARAMS.support, clearance: 0.0008,
    fabric: { ...FABRIC, warp: 80, weft: 40, shear: 5, bending: 0.002 },
  },
  allowance: 0,
  spacing: 0.04,
};

/** The Website jersey has a bending length of one centimetre. */
const SPORTS_JERSEY = {
  ...WORN.support.fabric, bending: 0.2 * 9.81 * (0.01 * 0.01 * 0.01),
};

const BOTH: IAutoMovieHumanUnderwear = {
  top: "bra",
  bottom: "boxerBriefs",
  color: "#124155",
};

/** A small patch in front, by default on the column. */
function gauze(at = { x: 0, y: 1.3, z: 0.136 }): AutoMovieArchetypeDressing.ILayer {
  const patch = AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "gauze", density: FABRIC.density, parts: [AutoMovieArchetypeGarmentPiece.patch({
      id: "gauze", grain: { x: 0, y: 1 }, allowance: 0,
      shape: { type: "strip", width: 0.04, length: 0.08 },
      placement: { translation: { x: 0, y: 0, z: 0 } },
    })],
  });
  return AutoMovieArchetypeDressing.layer({
    ...PARAMS.support, id: "dressing", garment: patch, color: "#ffffff",
    at, clearance: 0.001,
  });
}

/** One stand with a common waist, with or without a passage between its legs. */
function stand(direction: number, split: boolean): IAutoMovieDressingSurface {
  const x = [-0.135, -0.015, 0.015, 0.125];
  const y = [0.4, 0.75, 1.6];
  const positions = [-0.08, 0.08].flatMap((z) =>
    y.flatMap((up) => x.flatMap((aside) => [direction * aside, up, direction * z])));
  const indices: number[] = [];
  const face = (a: number, b: number, c: number, d: number) => indices.push(a, b, c, a, c, d);
  for (const i of split ? [0, 2, 4, 5, 6] : [0, 1, 2, 4, 5, 6]) {
    face(i, i + 4, i + 5, i + 1);
    face(i + 12, i + 13, i + 17, i + 16);
  }
  const rim = split ? [0, 1, 5, 6, 2, 3, 7, 11, 10, 9, 8, 4] : [0, 1, 2, 3, 7, 11, 10, 9, 8, 4];
  for (const [i, a] of rim.entries()) {
    const b = rim[(i + 1) % rim.length]!;
    face(a, b, b + 12, a + 12);
  }
  const joints = {
    a: { x: direction * 0.07, y: 0.7, z: 0 },
    b: { x: direction * -0.075, y: 0.7, z: 0 },
  };
  return {
    type: "surface", positions, indices, joints, pairs: [["a", "b"]],
    sections: {
      ...joints, belt: { x: 0, y: 0.81, z: 0 }, channel: { x: 0, y: 0.7, z: 0 },
    },
  };
}

/** Signed turns about a vertical line. A point on an edge has no winding. */
function turns(loop: readonly IAutoMovieVector2[], x: number = 0): number | null {
  const center = { x, y: 0 };
  let count = 0;
  for (const [i, a] of loop.entries()) {
    const b = loop[(i + 1) % loop.length]!;
    if (AutoMovieGeometryPlanarGeometry.pointOnSegment(center, a, b)) return null;
    // Count a vertex on the positive ray only at the lower end of an edge.
    if (a.y <= 0 && b.y > 0 && AutoMovieGeometryPlanarGeometry.planarSide(a, b, center) > 0) ++count;
    if (b.y <= 0 && a.y > 0 && AutoMovieGeometryPlanarGeometry.planarSide(a, b, center) < 0) --count;
  }
  return count;
}

interface IColumnTurns {
  openings: Record<string, number | null>;
  axisFaces: number;
}

/** Inspect the returned pose even if sewing or stretch missed its limit. */
function columnTurns(layer: IAutoMovieModelProducts.ILayer | undefined, x: number = 0): IColumnTurns | null {
  const topology = layer?.cut.topology;
  if (!layer || !topology) return null;
  const { positions } = layer.surface.mesh;
  const { indices, particles, rims } = topology;
  const drawn = particles.map((_, i) => ({ x: positions[3 * i]!, y: positions[3 * i + 2]! }));
  const sewn: IAutoMovieVector2[] = [];
  assert.deepEqual(layer.surface.mesh.indices, indices);
  assert.equal(positions.length, 3 * particles.length);
  const heights: number[] = [];
  for (const [i, id] of particles.entries()) {
    if (sewn[id]) {
      assert.deepEqual(drawn[i], sewn[id]);
      assert.equal(positions[3 * i + 1], heights[id]);
    }
    sewn[id] = drawn[i]!;
    heights[id] = positions[3 * i + 1]!;
  }
  const openings: Record<string, number | null> = {};
  for (const rim of rims) openings[rim.names[0]!] = turns(rim.particles.map((id) => sewn[id]!), x);
  let axisFaces = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const triangle = indices.slice(i, i + 3).map((row) => drawn[row]!);
    if (turns(triangle, x) !== 0) ++axisFaces;
  }
  return { openings, axisFaces };
}

/** Each neck edge has one material triangle. A seam may give its endpoints several draw copies. */
function neckEdges(cut: IAutoMovieGarmentCut): [number, number][] {
  const topology = cut.topology;
  assert.ok(topology);
  const { indices, particles, rims } = topology;
  const edge = rims.find(({ names }) => names.includes("neck"));
  assert.ok(edge && edge.names.every((name) => name === "neck"));
  return edge.particles.map((a, i) => {
    const b = edge.particles[(i + 1) % edge.particles.length]!;
    const pairs: [number, number][] = [];
    for (const [j, u] of indices.entries()) {
      const v = indices[j % 3 === 2 ? j - 2 : j + 1]!;
      if (particles[u] === a && particles[v] === b) pairs.push([u, v]);
    }
    assert.equal(pairs.length, 1);
    return pairs[0]!;
  });
}

/** The neck starts in four flat pieces. Only its sewn pose can enclose a column. */
function neckSection(cut: IAutoMovieGarmentCut, positions?: ArrayLike<number>) {
  const { flat, panels } = cut.topology!;
  const heights: number[] = [];
  const worn: number[] = [];
  const plan: IAutoMovieVector2[] = [];
  let rest = 0;
  let length = 0;
  for (const [a, b] of neckEdges(cut)) {
    const placement = cut.placements[panels[a]!]!;
    assert.equal(panels[a], panels[b]);
    assert.equal(placement.around, undefined);
    assert.equal(placement.turn.x ?? 0, 0);
    assert.equal(placement.turn.z, 0);
    for (const row of [a, b])
      heights.push(WAIST.y + placement.translation.y + flat[row]!.y - placement.pivot.y);
    rest += AutoMovieGeometryMath.hypot(flat[a]!.x - flat[b]!.x, flat[a]!.y - flat[b]!.y);
    if (!positions) continue;
    worn.push(positions[3 * a + 1]!);
    plan.push({ x: positions[3 * a]!, y: positions[3 * a + 2]! });
    length += AutoMovieGeometryMath.hypot(
      positions[3 * a]! - positions[3 * b]!,
      positions[3 * a + 1]! - positions[3 * b + 1]!,
      positions[3 * a + 2]! - positions[3 * b + 2]!,
    );
  }
  return {
    rest, maximum: rest * (1 + PARAMS.support.stretch),
    placed: [Math.min(...heights), Math.max(...heights)],
    settled: worn.length ? [Math.min(...worn), Math.max(...worn)] : null,
    length, plan,
  };
}

/** Test the whole projected rim against the 32 sides of the wearer's neck, including crossings between vertices. */
function neckOnStand(layer: IAutoMovieModelProducts.ILayer) {
  const { plan, ...section } = neckSection(layer.cut, layer.surface.mesh.positions);
  const ring = taped(MEASURES.neck, 1, 0).map(([x, , y]) => ({ x, y }));
  let girth = 0;
  let hits = 0;
  for (const [i, a] of ring.entries()) {
    const b = ring[(i + 1) % ring.length]!;
    girth += AutoMovieGeometryMath.hypot(a.x - b.x, a.y - b.y);
    for (const [j, p] of plan.entries())
      if (AutoMovieGeometryPlanarGeometry.segmentsMeet(a, b, p, plan[(j + 1) % plan.length]!)) ++hits;
  }
  return { ...section, girth, hits, inside: plan.filter((p) => AutoMovieGeometryPlanarGeometry.placeInRing(p, ring) >= 0).length };
}

/**
 * Compare each dressing with the same cuts, supports and contact requirements as the full stack.
 *
 * They are worn in the close cut and in a knit as thin and soft as the one that people wear. The lower of that cut is as
 * high as the cross seam reaches. The block ends at the level of the thigh, and the case about the way between the legs
 * shows that it is too short to go there.
 *
 * @param share Depth of the stand's trunk as a share of its width.
 */
function checkDressing(share: number, choice: "split" | "lower" | "bra" | "patched", withRings = false): void {
  const split = choice === "split" || choice === "lower";
  const patch = choice === "split" || choice === "patched";
  const skin = measured(share, true);
  const front = taped(MEASURES.chest, share, 0)[8]![2];
  const params: AutoMovieArchetypeUnderwear.IParams = {
    ...WORN, ...(withRings && { rings: { leftLeg: "left", rightLeg: "right" } }),
  };
  const set = AutoMovieArchetypeUnderwear.draft(undefined, params, {
    ...BOTH, top: choice === "lower" ? "none" : BOTH.top, bottom: split ? BOTH.bottom : "none",
  });
  const stack = AutoMovieArchetypeDressing.draft(undefined, {
    id: "sports", wearer: skin, coverage: set.coverage,
    layers: patch ? [gauze({ x: 0, y: LEVELS.bust, z: front + 0.001 }), set.layers] : set.layers,
  });
  const result = archetypeFamilyCompiler.model.product(stack, { type: "layers" });
  assert.deepEqual(result.warnings ?? [], []);
  const lower = result.value?.find(({ id }) => id === "boxerBriefs");
  const upper = result.value?.find(({ id }) => id === "bra");
  const left = columnTurns(lower, 0.09);
  const right = columnTurns(lower, -0.09);
  const chest = columnTurns(upper);
  assert.ok(result.success, result.success ? "" : JSON.stringify({
    left, right, chest, neck: upper && neckOnStand(upper),
    warnings: result.warnings?.map(({ path, reason }) => ({ path, reason })),
    errors: result.errors.map(({ path, producer, kind, reason }) => ({ path, producer, kind, reason })),
  }));
  if (split) {
    assert.equal(lower!.support.stretch, 0.5);
    assert.deepEqual(left, { openings: { waist: 1, "left.leg": -1, "right.leg": 0 }, axisFaces: 0 });
    assert.deepEqual(right, { openings: { waist: 1, "left.leg": 0, "right.leg": -1 }, axisFaces: 0 });
  }
  assert.deepEqual(result.value.map(({ id, cut }) => [
    id, cut.topology!.rims.map(({ names }) => names[0]).sort(),
  ]), [
    ...(patch ? [["dressing", ["gauze.rim"]]] : []),
    ...(split ? [["boxerBriefs", ["left.leg", "right.leg", "waist"]]] : []),
    ...(choice === "lower" ? [] : [["bra", ["band", "left.armhole", "neck", "right.armhole"]]]),
  ]);
  const fit = archetypeFamilyCompiler.model.product(stack, { type: "fit" });
  assert.ok(fit.success, fit.success ? "" : JSON.stringify(fit.errors));
  assert.deepEqual(fit.warnings ?? [], []);
  const report = fit.value.update(
    skin.positions,
    fit.value.layers.map(({ positions }) => new Float32Array(positions.length)),
    true,
  );
  const pairs = choice === "lower" ? ["skin:boxerBriefs"] : ["skin:bra"];
  if (patch) pairs.push("skin:dressing", "dressing:bra");
  if (choice === "split") pairs.push("boxerBriefs:bra", "skin:boxerBriefs", "dressing:boxerBriefs");
  assert.deepEqual(report.contacts?.map(({ inner, outer }) => (inner ?? "skin") + ":" + outer).sort(), pairs.sort());
  for (const contact of report.contacts!) assert.ok(contact.gap >= 0, JSON.stringify(contact));
  assert.deepEqual(report.regions.map(({ name }) => name).sort(), [
    ...(choice === "lower" ? [] : ["chest"]),
    ...(split ? ["pelvis"] : []),
  ]);
  for (const region of report.regions) {
    assert.ok(region.required > 0, JSON.stringify(region));
    assert.equal(region.unresolved, 0, JSON.stringify(region));
    assert.equal(region.uncovered, 0, JSON.stringify(region));
    assert.equal(region.reason, null);
    assert.equal(region.bare, undefined);
    assert.ok(region.success);
  }
  assert.deepEqual(report.findings ?? [], []);
  assert.deepEqual(report.warnings ?? [], []);
  assert.ok(report.success, JSON.stringify(report));
  assertGarmentTranslation(fit.value, skin.positions, report);
}

function fitUnderwear(
  skin: IAutoMovieDressingSurface,
  params: AutoMovieArchetypeUnderwear.IParams,
  choice: IAutoMovieHumanUnderwear,
): IAutoMovieResult<
  IAutoMovieModelProducts["fit"],
  IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">,
  IAutoMovieModelProducts["fit"] | null
> {
  return archetypeFamilyCompiler.model.product(
    AutoMovieArchetypeDressing.draft(undefined, {
      id: "sports",
      wearer: skin,
      ...AutoMovieArchetypeUnderwear.draft(undefined, params, choice),
    }),
    { type: "fit" },
  );
}
describe("AutoMovieArchetypeUnderwear", (): void => {
  test("selects the exact skin regions and dressing order for every upper and lower choice", () => {
    for (const top of ["none", "bra"] as const)
      for (const bottom of ["none", "briefs", "boxerBriefs"] as const) {
        const { layers, coverage } = AutoMovieArchetypeUnderwear.draft(undefined, WORN, {
          top, bottom, color: "#0a2b3c",
        });
        assert.deepEqual(layers.map(({ id }) => id), [bottom, top].filter((name) => name !== "none"));
        assert.ok(layers.every(({ id, garment, color }) => garment.id === id && color === "#0a2b3c"));
        assert.deepEqual(coverage.standoff, { minimum: 0.0005, maximum: 0.005 });
        assert.deepEqual(coverage.regions.map(({ name, by, parts }) => [
          name, by, parts.map(({ bounds }) => bounds.map(({ type, share }) => [type, share])),
        ]), [
          ...(top === "none" ? [] : [["chest", ["bra"], [
            [["beyond", 0.62], ["before", 0.8], ["before", 0.75], ["before", 0.75]],
          ]]]),
          ...(bottom === "none" ? [] : [["pelvis", ["briefs", "boxerBriefs"], [
            [["beyond", 0], ["before", 0.1]],
            [["before", 0.2], ["before", 0.1], ["before", 0.25], ["before", 0.25]],
          ]]]),
        ]);
      }
  });

  test("keeps lower stretch on the support without resizing the cut or changing coverage", () => {
    for (const bottom of ["briefs", "boxerBriefs"] as const) {
      const choice = { ...BOTH, top: "none" as const, bottom };
      const cuts: AutoMovieArchetypeUnderwear.IParams[] = [PARAMS, { ...PARAMS, fit: "close" }];
      if (bottom === "boxerBriefs") cuts.push({ ...WORN, cut: AutoMovieArchetypeUnderwear.SPORTS_CUT });
      for (const params of cuts) {
        const reference = AutoMovieArchetypeUnderwear.draft(undefined, params, choice);
        const [layer] = reference.layers;
        assert.ok(layer);
        assert.equal(layer.id, bottom);
        assert.equal(layer.stretch, 0.5);
        const cut = cutGarment(layer.garment);
        assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
        assert.deepEqual(cut.value.topology!.rims.map(({ names }) => names[0]).sort(), [
          "left.leg", "right.leg", "waist",
        ]);
        for (const stretch of [0, 0.4]) {
          const changed = AutoMovieArchetypeUnderwear.draft(undefined, {
            ...params, support: { ...params.support, stretch },
          }, choice);
          assert.deepEqual(changed.layers, [{ ...layer, stretch }]);
          assert.deepEqual(changed.coverage, reference.coverage);
          const alternative = cutGarment(changed.layers[0]!.garment);
          assert.ok(alternative.success, alternative.success ? "" : JSON.stringify(alternative.errors));
          assert.deepEqual(alternative.value.solution, cut.value.solution);
          assert.deepEqual(alternative.value.topology!.rims, cut.value.topology!.rims);
        }
      }
    }
  });

  test("walks both scoped sports forks from the held rim with inherited and explicit cross seams", () => {
    const measures = {
      ...WORN.measures, hips: 0.71845, seat: 0.87367, upperLeg: 0.52317,
      waistToHips: 0.10023, waistToSeat: 0.20047, waistToSeatSide: 0.20626,
      waistToUpperLeg: 0.27447, crossSeam: 0.69137, crossSeamFront: 0.34568,
    };
    const { boxerBriefs } = AutoMovieArchetypeUnderwear.SPORTS_CUT;
    const { crossSeam: _share, ...inherited } = boxerBriefs;
    const uses = [
      { id: "shorts", cut: inherited, reduction: 0.94 },
      { id: "sports", cut: boxerBriefs, reduction: 1 },
    ];
    const parts = uses.map(({ id, cut }) => AutoMovieArchetypeUnderwear.block("boxerBriefs", {
      ...WORN, measures, cut: { boxerBriefs: cut },
    }, { id }));
    const result = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, {
      id: "kit", density: SPORTS_JERSEY.density, spacing: 0.015, parts,
    }));
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const { pattern, holds, solution, topology } = result.value;
    assert.ok(topology);
    assert.equal(holds.length, 2);
    assert.equal(topology.rims.length, 6);
    const level = 0.1 * (0.27447 - 0.10023) - 0.10023;
    for (const [i, { id, reduction }] of uses.entries()) {
      const { ports } = parts[i]!;
      assert.deepEqual(ports["waist.frontLeft"]!.runs.map(({ piece }) => piece),
        [`${id}.left.side`, `${id}.left.front`]);
      assert.deepEqual(ports["waist.frontRight"]!.runs.map(({ piece }) => piece),
        [`${id}.right.front`, `${id}.right.side`]);
      assert.equal(holds[i]!.opening, `${id}.waist`);
      assert.ok(Math.abs(holds[i]!.level! - level) < 1e-10);
      assert.ok(Math.abs(solution[`${id}.seatDrop`]! - 0.94 * (0.20626 - 0.10023)) < 1e-10);
      for (const side of ["left", "right"]) {
        const sign = side === "left" ? 1 : -1;
        const front: IAutoMovieGarmentCut.IPlacement = result.value.placements[`${id}.${side}.front`]!;
        const back: IAutoMovieGarmentCut.IPlacement = result.value.placements[`${id}.${side}.back`]!;
        const flank: IAutoMovieGarmentCut.IPlacement = result.value.placements[`${id}.${side}.side`]!;
        const inset = result.value.placements[`${id}.${side}.inset`]!;
        assert.equal(front.translation.x, sign * 0.005);
        assert.equal(back.translation.x, front.translation.x);
        assert.equal(back.translation.z, -front.translation.z);
        assert.equal(flank.turn.y, sign * 90);
        assert.ok(Math.abs(inset.translation.z - front.translation.z - 0.02) < 1e-10);
        assert.ok(Math.abs(sign * flank.translation.x - inset.translation.z) < 1e-10);
        const leg = measureGarmentGirth(result.value, `${id}.${side}.leg`);
        assert.ok(Math.abs(leg - 0.95 * 0.52317) < 1e-10);
        for (const [face, tape] of [["front", 0.34568], ["back", 0.34569]] as const) {
          const panel = pattern.panels.find((p) => p.id === `${id}.${side}.${face}`)!;
          const points = panel.edges.find((edge) => edge.id === `${id}.centre`)!.points;
          const sewn = Math.abs(points[0]!.y - points.at(-1)!.y);
          assert.ok(Math.abs(sewn - reduction * (tape + level)) < 1e-9);
        }
      }
    }
    for (const { a, b } of topology.seams)
      for (const [i, row] of a.entries())
        assert.equal(topology.particles[row], topology.particles[b[i]!]);
  });

  test("applies the cross seam control only to a measured close fork", () => {
    const block = (params: AutoMovieArchetypeUnderwear.IParams, crossSeam?: number) =>
      AutoMovieArchetypeUnderwear.block("boxerBriefs", {
        ...params, cut: { boxerBriefs: { crossSeam } },
      });
    for (const params of [PARAMS, WORN]) {
      const original = block(params);
      const changed = block(params, 0);
      assert.deepEqual(changed, original);
      const result = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, { id: "plain", density: FABRIC.density, parts: [changed] }));
      assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
      assert.equal(result.value.topology!.rims.length, 3);
    }
    const measured = block({ ...WORN, measures: { ...WORN.measures, waistToSeatSide: 0.256 } }, 0);
    const invalid = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, { id: "low", density: FABRIC.density, parts: [measured] }));
    assert.ok(!invalid.success && invalid.errors.some((e) => e.path === "$.cut.boxerBriefs.crossSeam" && e.value === 0));
  });

  test("keeps the side tape finding when a zero seat drop prevents the waistband dart", () => {
    const set = AutoMovieArchetypeUnderwear.draft(undefined, {
      ...WORN, cut: AutoMovieArchetypeUnderwear.SPORTS_CUT,
      measures: { ...WORN.measures, waistToSeatSide: WORN.measures.waistToHips },
    }, { ...BOTH, top: "none" });
    const draft = set.layers[0]!.garment;
    const cut = cutGarment(JSON.parse(JSON.stringify(draft)));
    assert.ok(!cut.success);
    assert.ok(cut.errors.some(({ path, value }) => path === "$.measures.waistToSeatSide" && value === MEASURES.waistToHips));
    assert.ok(cut.errors.some(({ segments, value }) => segments.at(-1) === "denominator" && value === 0));
  });

  test("joins either lower cut to a bra through four stretch panels without an open waist", () => {
    const top = AutoMovieArchetypeUnderwear.block("bra", PARAMS, { id: "bra", attachedWaist: true });
    const order = ["frontLeft", "backLeft", "backRight", "frontRight"] as const;
    const trunk = order.map((id) => AutoMovieArchetypeGarmentPiece.strip({
      id, width: 0.19, length: 0.25, allowance: PARAMS.allowance,
    }));
    for (const garment of ["briefs", "boxerBriefs"] as const) {
      const lower = AutoMovieArchetypeUnderwear.block(garment, PARAMS, { id: "lower", attachedWaist: true });
      const cut = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, {
        id: garment, density: FABRIC.density, spacing: PARAMS.spacing,
        parts: [
          top, lower, ...trunk,
          ...order.flatMap((q, i) => [
            AutoMovieArchetypeGarmentSeam.join({ id: `band.${q}`, a: top.ports[`band.${q}`]!, b: trunk[i]!.ports.top!, ease: "spread" }),
            AutoMovieArchetypeGarmentSeam.join({ id: `waist.${q}`, a: trunk[i]!.ports.bottom!, b: lower.ports[`waist.${q}`]!, ease: "spread" }),
            AutoMovieArchetypeGarmentSeam.join({ id: q, a: trunk[i]!.ports.right!, b: trunk[(i + 1) % order.length]!.ports.left! }),
          ]),
        ],
      }));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      assert.deepEqual(cut.value.holds, []);
      assert.deepEqual(cut.value.topology!.rims.map((rim) => rim.names[0]).sort(), [
        "bra.left.armhole", "bra.neck", "bra.right.armhole", "lower.left.leg", "lower.right.leg",
      ]);
    }
  });

  test.each([0.135, 0.125])("compares each leg opening with a solid support of half-width %s", (halfWidth) => {
    const { positions } = wearer(halfWidth);
    // Every level between the held waist and either hem has the same unbroken contour.
    let girth = 0;
    for (let i = 0; i < 32; ++i) {
      const j = (i + 1) % 32;
      const x = positions[3 * i]!;
      const z = positions[3 * i + 2]!;
      girth += AutoMovieGeometryMath.hypot(positions[3 * j]! - x, positions[3 * j + 2]! - z);
      for (let row = 1; row <= 120; ++row) {
        const start = 3 * (row * 32 + i);
        assert.equal(positions[start], x);
        assert.equal(positions[start + 2], z);
      }
    }
    const [lower] = AutoMovieArchetypeUnderwear.draft(undefined, PARAMS, BOTH).layers;
    const result = cutGarment(lower!.garment);
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const { pattern, placements, holds, solution } = result.value;
    assert.equal(holds[0]!.opening, "waist");
    assert.ok(girth < solution.girth! * (1 + lower!.stretch));
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      const front = placements[`${side}.front`]!;
      const back = placements[`${side}.back`]!;
      assert.ok(sign * front.translation.x > 0 && sign * back.translation.x > 0);
      assert.ok(front.translation.z > 0.135 && back.translation.z < -0.135);
      assert.equal(front.turn.y, 0);
      assert.equal(back.turn.y, 180);
      const hem = pattern.panels.flatMap(({ edges }) => edges.filter(({ opening }) => opening === `${side}.leg`));
      assert.equal(hem.length, 3);
      let arc = 0;
      for (const { points } of hem)
        for (let i = 1; i < points.length; ++i)
          arc += AutoMovieGeometryMath.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
      // A leg fits its own thigh. It cannot encircle the entire trunk at this stretch.
      assert.ok(PARAMS.measures.upperLeg <= arc * (1 + lower!.stretch));
      assert.ok(arc * (1 + lower!.stretch) < girth, JSON.stringify({ side, arc, girth }));
    }
  });

  test("cancels every directed edge inside the sewn lower and leaves exactly three rims", () => {
    const [lower] = AutoMovieArchetypeUnderwear.draft(undefined, PARAMS, BOTH).layers;
    const cut = cutGarment(lower!.garment);
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const topology = cut.value.topology;
    assert.ok(topology);
    const { indices, particles, rims } = topology;
    const edges = new Set<string>();
    for (const [i, row] of indices.entries()) {
      const a = particles[row]!;
      const b = particles[indices[i % 3 === 2 ? i - 2 : i + 1]!]!;
      assert.notEqual(a, b);
      const key = a + ":" + b;
      assert.ok(!edges.has(key), key);
      edges.add(key);
    }
    assert.deepEqual(rims.map(({ names }) => names[0]).sort(), ["left.leg", "right.leg", "waist"]);
    for (const { particles: loop } of rims)
      for (const [i, a] of loop.entries()) {
        const b = loop[(i + 1) % loop.length]!;
        assert.ok(edges.delete(a + ":" + b));
        assert.ok(!edges.has(b + ":" + a));
      }
    for (const key of edges) {
      const [a, b] = key.split(":");
      assert.ok(edges.has(b + ":" + a), key);
    }
  });

  test("bounds both sewn leg rims between the end caps of a one-piece support", () => {
    const [lower] = AutoMovieArchetypeUnderwear.draft(undefined, PARAMS, BOTH).layers;
    const cut = cutGarment(lower!.garment);
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { placements, topology, holds } = cut.value;
    assert.ok(topology);
    assert.ok(Object.values(placements).every((p) => p.around === undefined));
    const { indices, flat, particles, rims } = topology;
    const edges = indices.map((a, i) => {
      const b = indices[i % 3 === 2 ? i - 2 : i + 1]!;
      const length = AutoMovieGeometryMath.hypot(flat[a]!.x - flat[b]!.x, flat[a]!.y - flat[b]!.y);
      return { from: particles[a]!, to: particles[b]!, length };
    });
    const rim = (name: string) => {
      const boundary = rims.find(({ names }) => names.includes(name));
      assert.ok(boundary && boundary.names.every((n) => n === name));
      return boundary.particles;
    };
    const waist = rim("waist");
    // Every path from a held particle bounds the possible vertical displacement.
    const reach = topology.masses.map(() => Infinity);
    for (const id of waist) reach[id] = 0;
    for (let pass = 0; pass < reach.length; ++pass) {
      let improved = false;
      for (const { from, to, length } of edges) {
        if (reach[from]! + length >= reach[to]!) continue;
        reach[to] = reach[from]! + length;
        improved = true;
      }
      if (!improved) break;
    }
    const factor = 1 + lower!.stretch;
    const height = WAIST.y + holds[0]!.level!;
    const drop = factor * Math.max(...reach);
    assert.ok(height - drop > 0.4 && height + drop < 1.6, JSON.stringify({ height, drop }));
    // The oriented boundaries of a sheet missing the axis sum to zero turns.
    // If the waist encircles this column, at least one leg must also encircle it.
    assert.equal(rims.length, 3);
    for (const side of ["left", "right"]) {
      const loop = rim(`${side}.leg`);
      let perimeter = 0;
      for (const [i, particle] of loop.entries()) {
        const next = loop[(i + 1) % loop.length]!;
        const matches = edges.filter(({ from, to }) => from === particle && to === next || from === next && to === particle);
        assert.equal(matches.length, 1);
        perimeter += matches[0]!.length;
      }
      // A convex loop about either column contains its inscribed diamond.
      const minimum = 4 * AutoMovieGeometryMath.hypot(0.125, 0.135);
      assert.ok(perimeter * factor < minimum, JSON.stringify({ side, perimeter, minimum }));
    }
  });

  test("distinguishes one support from two inside the same outer section", () => {
    for (const split of [false, true]) {
      const skin = stand(1, split);
      const target = { type: "dressing", id: split ? "split" : "solid", wearer: skin, layers: [] } as const;
      const outline = (...rows: number[]) => rows.map((i) => ({
        x: skin.positions[3 * i]!, y: skin.positions[3 * i + 2]!,
      }));
      const waist = outline(8, 11, 23, 20);
      const legs = split ? [outline(2, 3, 15, 14), outline(0, 1, 13, 12)] : [outline(0, 3, 15, 12)];
      for (const name of ["a", "b", "channel"]) {
        const result = archetypeFamilyCompiler.model.product(target, { type: "section", name });
        const x = skin.sections![name]!.x;
        assert.equal(turns(waist, x), 1);
        const enclosed = legs.filter((leg) => turns(leg, x) === 1);
        if (split && name === "channel") {
          assert.equal(enclosed.length, 0);
          assert.ok(!result.success && result.errors.length > 0);
          continue;
        }
        assert.equal(enclosed.length, 1);
        assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
        const { frontLeft, frontRight, backLeft, backRight } = result.value;
        const tape = frontLeft + frontRight + backLeft + backRight;
        const span = enclosed[0]![1]!.x - enclosed[0]![0]!.x;
        assert.ok(Math.abs(tape - 2 * (span + 0.16)) < 1e-12);
      }
    }
  });

  test.each([1, -1])("reads two distinct leg sections below a shared waist facing %s", (direction) => {
    const skin = stand(direction, true);
    const target = { type: "dressing", id: "stand", wearer: skin, layers: [] } as const;
    const read = (name: string) => archetypeFamilyCompiler.model.product(target, { type: "section", name });
    const tape = (name: string): number => {
      const result = read(name);
      assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
      const { frontLeft, frontRight, backLeft, backRight } = result.value;
      return frontLeft + frontRight + backLeft + backRight;
    };
    const belt = tape("belt");
    const left = tape("a");
    const right = tape("b");
    assert.ok(Math.abs(belt - 0.84) < 1e-12);
    assert.ok(Math.abs(left - 0.54) < 1e-12);
    assert.ok(Math.abs(right - 0.56) < 1e-12);
    const empty = read("channel");
    assert.ok(!empty.success && empty.errors.length > 0);
    assert.equal(tape("a"), left);
    const [lower] = AutoMovieArchetypeUnderwear.draft(undefined, PARAMS, BOTH).layers;
    const cut = cutGarment(lower!.garment);
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const allowed = cut.value.solution.thigh! * (1 + lower!.stretch);
    assert.ok(Math.max(left, right) < allowed && allowed < belt);
  });

  test("tracks the copies at the crotch from the flat start to their shared seam particles", () => {
    const [lower] = AutoMovieArchetypeUnderwear.draft(undefined, PARAMS, BOTH).layers;
    const cut = cutGarment(lower!.garment);
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { topology, placements, holds } = cut.value;
    assert.ok(topology);
    const { panels, particles, flat, seams } = topology;
    const at = (draw: number) => {
      const { turn, translation, pivot } = placements[panels[draw]!]!;
      assert.ok(turn.y === 0 || turn.y === 180);
      assert.equal(turn.z, 0);
      assert.equal(turn.x ?? 0, 0);
      return {
        x: translation.x + (turn.y === 0 ? 1 : -1) * (flat[draw]!.x - pivot.x),
        y: WAIST.y + holds[0]!.level! + translation.y + flat[draw]!.y - pivot.y,
        z: translation.z,
      };
    };
    const middles: number[] = [];
    for (const side of ["left", "right"]) {
      const seam = seams.find((s) => s.id === `${side}.crotch`);
      assert.ok(seam && seam.a.length > 1 && seam.a.length === seam.b.length);
      const crossed = new Set<string>();
      for (const [i, row] of seam.a.entries()) {
        const other: number = seam.b[i]!;
        assert.equal(panels[row], `${side}.back`);
        assert.equal(particles[row], particles[other]);
        if (flat[row]!.x === 0) middles.push(particles[row]!);
        const back = at(row);
        const front = at(other);
        assert.ok(back.z < -0.135 && front.z > 0.135);
        const t = -back.z / (front.z - back.z);
        const x = back.x + (front.x - back.x) * t;
        const y = back.y + (front.y - back.y) * t;
        // A straight pull between the initially separate copies crosses both
        // columns, although each of their flat panels starts outside them.
        if (Math.abs(x) < 0.125 && y > 0.4 && y < 1.6) crossed.add(panels[other]!);
      }
      assert.deepEqual(crossed, new Set([`${side}.front`, `${side}.inset`]));
    }
    assert.equal(middles.length, 2);
    assert.equal(middles[0], middles[1]);
    const shared = panels.filter((_, i) => particles[i] === middles[0]);
    assert.equal(shared.length, 4);
    assert.deepEqual(new Set(shared), new Set(["left.front", "right.front", "left.back", "right.back"]));
  });

  for (const halfWidth of [0.135, 0.125])
  test(`tells that one column of width ${2 * halfWidth} cannot wear the two legs of a sports set, and returns its shape`, (): void => {
    // The column has no shoulders, so its bra would only add findings of its own.
    const set = AutoMovieArchetypeUnderwear.draft(undefined, PARAMS, { ...BOTH, top: "none" });
    const layer = gauze();
    const skin: IAutoMovieDressingSurface = wearer(halfWidth);
    const [lower] = set.layers;
    const cut = archetypeFamilyCompiler.model.product(lower!.garment, { type: "cut" });
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    // The waist goes round the column, so one leg has to as well. Even stretched to its limit it is shorter than
    // the diamond inside the column, which is shorter than any loop round it.
    assert.ok(cut.value.solution.thigh! * (1 + lower!.stretch) < 4 * AutoMovieGeometryMath.hypot(halfWidth, 0.135));
    const stack = AutoMovieArchetypeDressing.draft(undefined, {
      id: "sports", wearer: skin, coverage: set.coverage, layers: [layer, set.layers],
    });
    const result = archetypeFamilyCompiler.model.product(stack, { type: "layers" });
    assert.ok(!result.success && result.value);
    const layers = result.value;
    const told = result.errors.map(({ path, reason }) => ({ id: layers[Number(/^\$\.layers\[(\d+)\]/.exec(path)?.[1])]?.id, reason }));
    assert.deepEqual([...new Set(told.map(({ id }) => id))], ["boxerBriefs"], JSON.stringify(told));
    assert.ok(told.some(({ reason }) => /the seam at .+ m apart|must stretch by/.test(reason)), JSON.stringify(told));
    // That is the reason, in either of its two forms. An opening for one thigh goes round the whole column, beyond
    // what it can stretch to. Or none does, and the column stands between the two sides of a seam, as thick as it is.
    const kept: number[] = told.flatMap(({ reason }) => /the seam at .+? is kept (\S+) m apart/.exec(reason)?.slice(1).map(Number) ?? []);
    const thick: number = 2 * Math.min(halfWidth, 0.135);
    const worn = layers.find(({ id }) => id === "boxerBriefs")!;
    assert.equal(worn.support.stretch, 0.5);
    const { particles, rims } = worn.cut.topology!;
    const { openings } = columnTurns(worn)!;
    const first: number[] = [];
    for (const [row, particle] of particles.entries()) first[particle] ??= 3 * row;
    const { positions } = worn.surface.mesh;
    const legs = rims.filter(({ names }) => names[0]!.endsWith(".leg")).map(({ names, particles: loop }) => ({
      turns: openings[names[0]!],
      length: loop.reduce((sum, particle, i) => {
        const a = first[particle]!, b = first[loop[(i + 1) % loop.length]!]!;
        return sum + AutoMovieGeometryMath.hypot(
          positions[a]! - positions[b]!, positions[a + 1]! - positions[b + 1]!, positions[a + 2]! - positions[b + 2]!,
        );
      }, 0),
    }));
    const limit: number = cut.value.solution.thigh! * (1 + lower!.stretch);
    assert.ok(
      legs.some(({ turns, length }) => turns !== 0 && length > limit) || kept.some((gap) => gap >= thick),
      JSON.stringify({ legs, limit, kept, thick, told }),
    );
    for (const { surface, cut: own } of layers) assert.equal(surface.mesh.positions.length, 3 * own.topology!.particles.length);
    assert.deepEqual(layers.map(({ id, cut }) => [
      id, cut.topology!.rims.map((r) => r.names[0]).sort(),
    ]), [
      ["dressing", ["gauze.rim"]],
      ["boxerBriefs", ["left.leg", "right.leg", "waist"]],
    ]);
  });

  test.each([0.7, 0.8])("the lower reaches between the legs in its close cut and not in its block at a depth share of %s", (share) => {
    const skin = measured(share);
    for (const fit of ["block", "close"] as const) {
      const [lower] = AutoMovieArchetypeUnderwear.draft(undefined, { ...PARAMS, ...(fit === "close" && { fit }) }, BOTH).layers;
      const cut = cutGarment(lower!.garment);
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      const { pattern, holds } = cut.value;
      // The two seams along the middle meet at the crotch, and their upper ends hang from the waistband.
      const cloth: number = ["left.front", "left.back"].reduce((sum, id) => {
        const { points } = pattern.panels.find((panel) => panel.id === id)!.edges.find((edge) => edge.id === "centre")!;
        return points.reduce((length, point, i) => i === 0 ? length
          : length + AutoMovieGeometryMath.hypot(point.x - points[i - 1]!.x, point.y - points[i - 1]!.y), sum);
      }, 0);
      const level: number = WAIST.y + holds[0]!.level!;
      const body: number = crossSeam(skin, 1, level) + crossSeam(skin, -1, level);
      assert.equal(cloth * (1 + lower!.stretch) >= body, fit === "close", JSON.stringify({ fit, cloth, body }));
    }
  });

  test.each([0.7, 0.8])("checks the separate thigh passages at a depth share of %s", (share) => {
    const skin = measured(share);
    const stack = AutoMovieArchetypeDressing.draft(undefined, { id: "stand", wearer: skin, layers: [] });
    const [lower] = AutoMovieArchetypeUnderwear.draft(undefined, PARAMS, BOTH).layers;
    const cut = cutGarment(lower!.garment);
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const maximum = cut.value.solution.thigh! * (1 + lower!.stretch);
    for (const name of ["waist", "left", "right"]) {
      const result = archetypeFamilyCompiler.model.product(stack, { type: "section", name });
      assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
      const { frontLeft, frontRight, backLeft, backRight } = result.value;
      const girth = frontLeft + frontRight + backLeft + backRight;
      if (name === "waist") assert.ok(girth > maximum);
      else assert.ok(girth < maximum);
    }
    const channel = archetypeFamilyCompiler.model.product(stack, { type: "section", name: "channel" });
    assert.ok(!channel.success && channel.errors.length > 0);
  });

  test.each([0.7, 0.8])("the stand has the measures that it is made from at a depth share of %s", (share) => {
    const skin = measured(share);
    const measures = MEASURES;
    // This stand has no arms, so it has no armpit for `waistToArmpit`.
    // Five millimetres are the rounding of measures that are stated in centimetres.
    const agrees = (name: string, read: number, stated: number): void =>
      assert.ok(Math.abs(read - stated) < 0.005, JSON.stringify({ name, read, stated }));
    // A tape is taut. It passes over a hollow, and round the seat it goes from one leg to the other.
    const taut: (points: readonly (readonly [number, number])[]) => number = AutoMovieGeometryPlanarHull.preparePerimeter(0, 1);
    const round = (level: number, of: (x: number) => boolean = () => true): number =>
      taut(cutsAt(skin, "y", level).flat().filter(([x]) => of(x)));
    const { waist, hips, bust, neck, left } = skin.sections!;
    agrees("waist", round(waist!.y), measures.waist);
    agrees("hips", round(hips!.y), measures.hips);
    agrees("bust", round(bust!.y), measures.chest);
    agrees("neck", round(neck!.y), measures.neck);
    agrees("left", round(left!.y, (x) => x > 0), measures.upperLeg);
    agrees("right", round(left!.y, (x) => x < 0), measures.upperLeg);
    agrees("seat", round(WAIST.y - measures.waistToSeat), measures.seat);
    const tip: number = skin.joints["leftUpperArm"]!.x;
    let wide: number = 0;
    for (let i = 0; i < skin.positions.length; i += 3) if (skin.positions[i + 1]! > LEVELS.bust) wide = Math.max(wide, skin.positions[i]!);
    agrees("shoulderToShoulder", wide, tip);
    agrees("crossSeam", crossSeam(skin, 1) + crossSeam(skin, -1), measures.crossSeam);
    agrees("crossSeamFront", crossSeam(skin, 1), measures.crossSeamFront);
    const top = (x: number): number => Math.max(...cutsAt(skin, "x", x).flat().map(([y]) => y));
    agrees("shoulderSlope", top(0.08) - top(0.18), 0.1 * AutoMovieGeometryMath.tan(AutoMovieGeometryMath.radians(measures.shoulderSlopeFront)));
    // The lengths run straight down from beside the neck, over the front or the back.
    const beside = cutsAt(skin, "x", taped(measures.neck, 1, 0)[0]![0] + 0.005);
    const down = (ahead: 1 | -1, level: number): number => beside.reduce((sum, [[y, z], [v, w]]) =>
      sum + AutoMovieGeometryMath.hypot(v - y, w - z) * above(ahead * z, ahead * w) * above(y - level, v - level), 0);
    agrees("hpsToBust", down(1, LEVELS.bust), measures.hpsToBust);
    agrees("hpsToWaistFront", down(1, WAIST.y), measures.hpsToWaistFront);
    agrees("hpsToWaistBack", down(-1, WAIST.y), measures.hpsToWaistBack);
  });

  test.each([0.7, 0.8])("fits the patched sports set on separate legs at a depth share of %s", (share) => {
    checkDressing(share, "split");
  });

  test("the sewn neck goes round the wearer's neck and cannot slip down over the shoulders", () => {
    const [lower, upper] = AutoMovieArchetypeUnderwear.draft(undefined, PARAMS, BOTH).layers;
    for (const layer of [lower!, upper!]) {
      const cut = cutGarment(layer.garment);
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      const { topology, placements } = cut.value;
      assert.ok(topology);
      // At placement every triangle belongs to one rigid chart, so its material metric is unchanged.
      for (let i = 0; i < topology.indices.length; i += 3) {
        const names: string[] = topology.indices.slice(i, i + 3).map((row: number): string => topology.panels[row]!);
        assert.equal(new Set(names).size, 1);
        assert.equal(placements[names[0]!]!.around, undefined);
      }
      if (layer !== upper) continue;
      for (const [panel, angle] of [
        ["left.front", 45], ["left.back", 135], ["right.front", -45], ["right.back", 225],
      ] as const) {
        const body = placements[panel]!;
        const band = placements[`${panel}.band`]!;
        assert.equal(body.turn.y, angle);
        assert.equal(band.turn.y, angle);
        assert.ok(Math.abs(body.translation.y - band.translation.y - 0.02) < 1e-10);
      }
      assert.deepEqual(cut.value.holds, []);
      const { rest, maximum, placed } = neckSection(cut.value);
      const { neck, hpsToWaistBack, shoulderToShoulder } = MEASURES;
      // It begins below the high point of the shoulder on the pattern.
      assert.ok(placed[0]! > 0.75 && placed[1]! < WAIST.y + hpsToWaistBack);
      assert.ok(rest > neck, String(rest));
      // A loop round both shoulders goes at least there and back between their tips.
      assert.ok(maximum < 2 * shoulderToShoulder, String(maximum));
    }
  });

  test.each([0.7, 0.8])("fits the lower alone on separate legs at a depth share of %s", (share) => {
    checkDressing(share, "lower");
  });

  test.each([0.7, 0.8])("wraps each leg before drawing the lower at a depth share of %s", (share) => {
    checkDressing(share, "lower", true);
  });

  test.each([0.7, 0.8])("fits the bra alone at a depth share of %s", (share) => {
    checkDressing(share, "bra");
  });

  test.each([0.7, 0.8])("fits the bra over the patch without the lower at a depth share of %s", (share) => {
    checkDressing(share, "patched");
  });

  test("cuts the named waist arc of the selected dressing", (): void => {
    const compiler: AutoMovieCompilerModel = new AutoMovieCompilerModel();
    try {
      const added = compiler.add({
        type: "dressing",
        id: "stand",
        wearer: wearer(),
        layers: [],
      });
      assert.ok(added.success, added.success ? "" : JSON.stringify(added));
      const dressing = { target: "dressing", id: "stand" } as const;
      const waist = compiler.product(dressing, { type: "section", name: "waist" });
      assert.ok(waist.success, waist.success ? "" : JSON.stringify(waist));
      const block = AutoMovieArchetypeGarmentDraft.draft(undefined, {
        id: "quarter", density: FABRIC.density, parts: [AutoMovieArchetypeGarmentPiece.trapezoid({
          id: "quarter",
          waist: { type: "section", section: "waist", arc: "frontLeft" },
          ease: 0,
          hem: 0.3,
          length: 0.5,
          allowance: 0,
          grain: { x: 0, y: 1 },
        })],
      });
      const cut = compiler.product(block, { type: "cut", dressing });
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
      assert.equal(cut.value.solution["quarter.width"], waist.value.frontLeft);
    } finally {
      compiler.close();
    }
  });
  test("holds the Bruce rim one rise above the high hip and keeps the bra at its own origin", (): void => {
    const set = AutoMovieArchetypeUnderwear.draft(undefined, PARAMS, BOTH);
    const [boxer, bra] = set.layers;
    assert.ok(boxer && bra);
    // Both are placed about the same waist. The boxer's cut says how far below it is held.
    for (const { at } of [boxer, bra]) assert.deepEqual(at, { x: 0, y: 1, z: 0 });
    const cut = archetypeFamilyCompiler.model.product(boxer.garment, { type: "cut" });
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
    // A 100 mm thigh drop gives a 10 mm rise from the hips, 200 mm below the waist.
    const level = cut.value.holds[0]!.level!;
    assert.ok(Math.abs(level - (0.01 - 0.2)) < 1e-12);
    for (const placement of Object.values(cut.value.placements))
      assert.ok(Math.abs(level + placement.translation.y + 0.2) < 1e-12);
  });

  test("the close cut changes the block ease without changing the wearer or fit gates", () => {
    const normal = AutoMovieArchetypeUnderwear.draft(undefined, PARAMS, BOTH);
    const close = AutoMovieArchetypeUnderwear.draft(undefined, { ...PARAMS, fit: "close" }, BOTH);
    assert.deepEqual(close.coverage, normal.coverage);
    const worn = (set: AutoMovieArchetypeUnderwear.ISet) => set.layers.map(({ garment: _, ...layer }) => layer);
    assert.deepEqual(worn(close), worn(normal));
    for (const set of [normal, close]) {
      const [boxer, bra] = set.layers;
      const lower = archetypeFamilyCompiler.model.product(boxer!.garment, { type: "cut" });
      const upper = archetypeFamilyCompiler.model.product(bra!.garment, { type: "cut" });
      assert.ok(lower.success, lower.success ? "" : JSON.stringify(lower.errors));
      assert.ok(upper.success, upper.success ? "" : JSON.stringify(upper.errors));
      const fitted = set === close;
      const cuts = AutoMovieArchetypeUnderwear.CUTS[fitted ? "close" : "block"];
      // The seat, 1.0 m, is wider than the hips, 0.96 m.
      assert.equal(lower.value.solution.girth, cuts.boxerBriefs.hips);
      assert.equal(lower.value.solution.thigh, 0.55 * cuts.boxerBriefs.leg);
      assert.equal(lower.value.solution.height, fitted ? (0.35 - 0.2) * Number(cuts.boxerBriefs.height) : 0.3 - 0.2);
      assert.equal(upper.value.solution.chestWidth, cuts.bra.chest / 4);
      assert.deepEqual([upper.value.solution["front.slopeAngle"], upper.value.solution["back.slopeAngle"]], [20, 20]);
      assert.equal(upper.value.solution.shoulder, 0.42 * 0.5 * cuts.bra.shoulder);
      assert.equal(upper.value.solution.band, (0.42 + PARAMS.measures.waistToHips) * cuts.bra.bandHeight);
      // The block shortens the way to the armpit by 2 % for its depth and half of 5 % for the biceps.
      assert.equal(upper.value.solution.underarm, 0.42 - 0.2 * cuts.bra.underarm);
      // Cloth that reached above the armpit would be caught between the arm and the trunk.
      assert.ok(upper.value.solution.underarm! >= 0.42 - 0.2);
      if (fitted) {
        // Above the waist, the band's line is at a sixth of the back and the bust line at what the front tape leaves.
        assert.ok(Math.abs(upper.value.solution.bustDrop! - (0.405 - 0.28 - 0.42 / 6) * 0.5) < 1e-12);
        assert.ok(
          upper.value.solution.hemWidth! < upper.value.solution.chestWidth! &&
            upper.value.solution.hemWidth! > upper.value.solution.waistWidth!,
          "close bra hem tapers between waistWidth and chestWidth",
        );
      }
    }
  });

  test("cuts each garment by the author's own figures", () => {
    const own = AutoMovieArchetypeUnderwear.draft(undefined, {
      ...PARAMS,
      cut: { bra: { chest: 0.9, bandHeight: 0.05 }, boxerBriefs: { hips: 0.8, rise: 0.2 } },
    }, BOTH);
    const [boxer, bra] = own.layers.map(({ garment }) => archetypeFamilyCompiler.model.product(garment, { type: "cut" }));
    assert.ok(boxer?.success, JSON.stringify(boxer));
    assert.ok(bra?.success, JSON.stringify(bra));
    assert.equal(boxer.value.solution.girth, 1.0 * 0.8);
    // A figure that the author leaves out stays the block's.
    assert.equal(boxer.value.solution.thigh, 0.55 * AutoMovieArchetypeUnderwear.CUTS.block.boxerBriefs.leg);
    // 100 mm from the hips, 200 mm below the waist, to the thigh, and a fifth of it above them.
    assert.ok(Math.abs(boxer.value.holds[0]!.level! - (0.02 - 0.2)) < 1e-12);
    assert.equal(bra.value.solution.chestWidth, 0.9 / 4);
    assert.equal(bra.value.solution.band, (0.42 + PARAMS.measures.waistToHips) * 0.05);
    for (const [name, share] of [["strapWidth", 0.95], ["underarm", 1.05]] as const) {
      const wrong = archetypeFamilyCompiler.model.product(
        AutoMovieArchetypeUnderwear.draft(undefined, { ...PARAMS, cut: { bra: { [name]: share } } }, BOTH).layers[1]!.garment,
        { type: "cut" },
      );
      assert.ok(!wrong.success);
      assert.ok(wrong.errors.some(({ path }) => path.includes(name)), JSON.stringify(wrong.errors));
    }
  });

  test("cuts briefs alone, held at the waist and asked to cover the pelvis only", (): void => {
    const set = AutoMovieArchetypeUnderwear.draft(
      undefined,
      PARAMS, { ...BOTH, top: "none", bottom: "briefs" },
    );
    assert.deepEqual(set.layers.map(({ id }) => id), ["briefs"]);
    assert.deepEqual(set.coverage.regions.map(({ name }) => name), ["pelvis"]);
    const cut = archetypeFamilyCompiler.model.product(set.layers[0]!.garment, { type: "cut" });
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
    assert.deepEqual(cut.value.pattern.panels.map(({ id }) => id).sort(),
      ["left.back", "left.front", "right.back", "right.front"]);
    assert.deepEqual(cut.value.holds.map(({ opening }) => opening), ["waist"]);
    // One waist and two legs stay open.
    assert.deepEqual(cut.value.topology!.rims.map(({ names }) => names[0]).sort(), ["left.leg", "right.leg", "waist"]);
  });

  // Measured tapes from 98ac3431c2c, Website job 162284687975.
  test("projects a measured shoulder onto each flat chart and keeps the pitch inside the chest", () => {
    for (const [chest, waist, neck, shoulderToShoulder, shoulderSlope, shoulderSlopeFront, shoulderSlopeBack,
      hpsToBust, hpsToWaistFront, hpsToWaistBack, waistToArmpit, waistToHips] of [
      [0.7827641, 0.609874, 0.3198508, 0.4002086, 23.7795282, 30.1886518, 21.0511402, 0.2378382, 0.3831789, 0.3571063, 0.1933095, 0.1022337],
      [1.2148843, 1.100592, 0.4510351, 0.4481294, 23.5556548, 27.9159973, 16.8275708, 0.3331369, 0.4501286, 0.3786364, 0.1707052, 0.1219687],
      [0.815655, 0.6400082, 0.376882, 0.43612, 23.1654327, 29.9287527, 19.6839255, 0.2400863, 0.3924536, 0.383487, 0.2065134, 0.1048916],
      // Updated tapes from f565dad, Website job 162564727769.
      [0.78260084, 0.60987633, 0.3198498, 0.40013643, 23.78509708, 28.72386449, 22.0924569, 0.24218245, 0.38151838, 0.35836164, 0.19330954, 0.1022337],
      [1.20932445, 1.10086943, 0.45103547, 0.44812528, 23.55615993, 27.80062206, 16.66339315, 0.33974013, 0.45067317, 0.37853129, 0.17070521, 0.12196872],
      [0.81280392, 0.64000858, 0.37688224, 0.43610787, 23.164839, 29.59875558, 19.70319862, 0.2497758, 0.39210554, 0.3830661, 0.20651338, 0.10489164],
      [0.81330756, 0.64072813, 0.37511786, 0.44950578, 27.547713, 32.934136, 23.621428, 0.23908375, 0.38541342, 0.37620254, 0.20251338, 0.11189164],
    ] as const) {
      const measures = {
        ...WORN.measures, chest, waist, neck, shoulderToShoulder, shoulderSlope, shoulderSlopeFront, shoulderSlopeBack,
        hpsToBust, hpsToWaistFront, hpsToWaistBack, waistToArmpit, waistToHips,
      };
      const cut = (span: number) => cutGarment(AutoMovieArchetypeUnderwear.draft(undefined, {
        ...WORN, spacing: 0.02, measures: { ...measures, shoulderToShoulder: span },
      }, { ...BOTH, bottom: "none" }).layers[0]!.garment);
      const top = cut(shoulderToShoulder);
      assert.ok(top.success, top.success ? "" : JSON.stringify(top.errors));
      const { solution, placements, topology } = top.value;
      assert.ok(topology);
      const high = neck / 4.8;
      // The tape follows the back of the neck before descending the shoulder.
      const run = shoulderToShoulder / 2 - neck / 4;
      assert.ok(Math.abs(solution.shoulder! - solution.neckSpan! - 0.97 * run) < 1e-12);
      const horizontal = high + run * AutoMovieGeometryMath.cos(shoulderSlope * Math.PI / 180);
      assert.ok(horizontal * 0.97 * 0.98 < solution.chestWidth!);
      // Check the laid vertices, including the band and both mirrored quarters,
      // before the first clearance moves them away from a circular torso.
      const placed = AutoMovieGeometryGarmentPlacement.placeGarment(topology, placements, WAIST, { x: 1, y: 0, z: 0 });
      for (const [i, panel] of topology.panels.entries()) {
        const sign = panel.includes(".front") ? 1 : -1;
        assert.ok(sign * placed[3 * i + 2]! > chest / (2 * Math.PI) + WORN.support.clearance, panel);
      }
      assertGarmentFields(cut(chest * 0.6), ["$.measures.shoulderToShoulder"]);
    }
  });

  test("carries a straight hip to the waist when the abdomen is wider than the seat", () => {
    const measures = {
      ...WORN.measures, waist: 1.20929, hips: 1.183302, seat: 1.181369, upperLeg: 0.728796,
      waistToHips: 0.057016, waistToSeat: 0.114032, waistToSeatSide: 0.114185,
      waistToUpperLeg: 0.174032, crossSeam: 0.613594, crossSeamFront: 0.292803,
    };
    const rise = measures.waistToHips / (measures.waistToUpperLeg - measures.waistToHips);
    const set = AutoMovieArchetypeUnderwear.draft(undefined, {
      ...WORN, spacing: 0.02, cut: { boxerBriefs: { rise } }, measures,
    }, { ...BOTH, top: "none" });
    const cut = cutGarment(set.layers[0]!.garment);
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    assert.ok(Math.abs(cut.value.holds[0]!.level!) < 1e-12);
    assert.equal(cut.value.solution.hipIntake, 0);
    for (const { translation } of Object.values(cut.value.placements))
      assert.ok(Math.abs(translation.y + measures.waistToHips) < 1e-12);
  });

  // Measured tapes from Website job 162914100458, in the order of the six builds.
  // These checks end at the cut. Only a dressed wearer can establish coverage.
  test.each([
    { top: "bra",
      waist: 0.60987633, hips: 0.72647719, seat: 0.87381552,
      upperLeg: 0.52159865, waistToHips: 0.1022337, waistToSeat: 0.20446739,
      waistToSeatSide: 0.21028458, waistToUpperLeg: 0.27246739, crossSeam: 0.69099338,
      crossSeamFront: 0.33090754, chest: 0.78260084, neck: 0.3198498,
      shoulderToShoulder: 0.40013643, shoulderSlope: 23.78509708, shoulderSlopeFront: 28.72386449,
      shoulderSlopeBack: 22.0924569, hpsToBust: 0.24218245, hpsToWaistFront: 0.38151838,
      hpsToWaistBack: 0.35836164, waistToArmpit: 0.19330954,
    },
    { top: "none",
      waist: 0.78307251, hips: 0.87896459, seat: 0.99287828,
      upperLeg: 0.64533501, waistToHips: 0.10838103, waistToSeat: 0.21676205,
      waistToSeatSide: 0.22045413, waistToUpperLeg: 0.26676205, crossSeam: 0.73674294,
      crossSeamFront: 0.33956,
    },
    { top: "bra",
      waist: 1.10086943, hips: 1.19495221, seat: 1.32001339,
      upperLeg: 0.82816432, waistToHips: 0.12196872, waistToSeat: 0.24393745,
      waistToSeatSide: 0.24839351, waistToUpperLeg: 0.31193745, crossSeam: 0.89378956,
      crossSeamFront: 0.43612669, chest: 1.20932445, neck: 0.45103547,
      shoulderToShoulder: 0.44812528, shoulderSlope: 23.55615993, shoulderSlopeFront: 27.80062206,
      shoulderSlopeBack: 16.66339315, hpsToBust: 0.33974013, hpsToWaistFront: 0.45067317,
      hpsToWaistBack: 0.37853129, waistToArmpit: 0.17070521,
    },
    { top: "none",
      waist: 1.21077769, hips: 1.18037857, seat: 1.1877567,
      upperLeg: 0.74676972, waistToHips: 0.06101595, waistToSeat: 0.1220319,
      waistToSeatSide: 0.12225556, waistToUpperLeg: 0.1760319, crossSeam: 0.61568073,
      crossSeamFront: 0.31461665,
    },
    { top: "bra",
      waist: 0.64000858, hips: 0.75736368, seat: 0.90694312,
      upperLeg: 0.54566542, waistToHips: 0.10489164, waistToSeat: 0.20978329,
      waistToSeatSide: 0.21612587, waistToUpperLeg: 0.28378329, crossSeam: 0.71302165,
      crossSeamFront: 0.34491423, chest: 0.81280392, neck: 0.37688224,
      shoulderToShoulder: 0.43610787, shoulderSlope: 23.164839, shoulderSlopeFront: 29.59875558,
      shoulderSlopeBack: 19.70319862, hpsToBust: 0.2497758, hpsToWaistFront: 0.39210554,
      hpsToWaistBack: 0.3830661, waistToArmpit: 0.20651338,
    },
    { top: "none",
      waist: 0.93013277, hips: 0.95919987, seat: 0.99666965,
      upperLeg: 0.58634526, waistToHips: 0.11964129, waistToSeat: 0.23928259,
      waistToSeatSide: 0.24012122, waistToUpperLeg: 0.28928259, crossSeam: 0.7917215,
      crossSeamFront: 0.37415795,
    },
  ] as const)("walks the close sports cut from its own held level for waist $waist", ({ top, ...tapes }) => {
    const { waist, hips, waistToHips, waistToUpperLeg, crossSeam, crossSeamFront } = tapes;
    const drop = waistToUpperLeg - waistToHips;
    const rise = top === "bra" ? 0.1 : waist > hips ? waistToHips / drop : 0.2;
    const measures = { ...MEASURES, waistToUnderbust: "block" as const, ...tapes };
    const { layers } = AutoMovieArchetypeUnderwear.draft(undefined, {
      ...WORN, spacing: 0.015, measures, rings: { trunk: "trunk" },
      support: { ...WORN.support, fabric: SPORTS_JERSEY },
      cut: {
        bra: AutoMovieArchetypeUnderwear.SPORTS_CUT.bra,
        boxerBriefs: { ...AutoMovieArchetypeUnderwear.SPORTS_CUT.boxerBriefs, rise },
      },
    }, { ...BOTH, top });
    assert.equal(layers.length, top === "bra" ? 2 : 1);
    for (const { garment, stretch } of layers) {
      assert.equal(stretch, 0.5);
      const cut = cutGarment(garment);
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      const { solution, holds, topology, pattern } = cut.value;
      assert.ok(topology);
      if (garment.id === "bra") {
        assert.equal(top, "bra");
        for (const side of ["left", "right"])
          for (const [face, angle] of [["front", 0], ["back", 180]] as const) {
            const body: IAutoMovieGarmentCut.IPlacement = cut.value.placements[`${side}.${face}`]!;
            const band: IAutoMovieGarmentCut.IPlacement = cut.value.placements[`${side}.${face}.band`]!;
            assert.equal(body.around, "trunk");
            assert.equal(band.around, "trunk");
            assert.equal(body.turn.y, angle);
            assert.equal(band.turn.y, angle);
            assert.deepEqual(body.translation, band.translation);
          }
        assert.ok(Math.abs(solution.underarm! - (measures.hpsToWaistBack - 0.98 * measures.waistToArmpit)) < 1e-10);
        assert.ok(Math.abs(solution.chestWidth! * 4 - 0.94 * measures.chest) < 1e-10);
        assert.ok(solution.chestWidth! * 4 * (1 + stretch) >= measures.chest);
        continue;
      }
      assert.equal(garment.id, "boxerBriefs");
      const level = rise * drop - waistToHips;
      assert.ok(Math.abs(solution.seatDrop! - 0.94 * (tapes.waistToSeatSide - waistToHips)) < 1e-10);
      assert.ok(Math.abs(holds[0]!.level! - level) < 1e-10);
      assert.deepEqual(topology.rims.map(({ names }) => names[0]).sort(), ["left.leg", "right.leg", "waist"]);
      // Even uniform stretch must get the waistband over the widest tape.
      // Local strain at the fork still needs a drape on the measured wearer.
      const band = measureGarmentGirth(cut.value, "waist");
      assert.ok(band * (1 + stretch) >= Math.max(waist, hips, tapes.seat));
      for (const leg of ["left.leg", "right.leg"]) {
        const girth = measureGarmentGirth(cut.value, leg);
        assert.ok(Math.abs(girth - 0.95 * tapes.upperLeg) < 1e-10, leg);
        assert.ok(girth * (1 + stretch) >= tapes.upperLeg, leg);
      }
      for (const face of ["front", "back"]) {
        const tape = face === "front" ? crossSeamFront : crossSeam - crossSeamFront;
        for (const side of ["left", "right"]) {
          const panel: (typeof pattern.panels)[number] = pattern.panels.find(({ id }) => id === side + "." + face)!;
          const points: readonly IAutoMovieVector2[] = panel.edges.find(({ id }) => id === "centre")!.points;
          const length = Math.abs(points[0]!.y - points.at(-1)!.y);
          assert.ok(Math.abs(length - (tape + level)) < 1e-9, JSON.stringify({ side, face, length, tape, level }));
        }
      }
    }
  });

  test("the sports jersey reaches round the fork of a small stand within its stretch", () => {
    // Scale the stand and the tapes together. The jersey, its clearance and
    // the stitch spacing stay the same, so the tight turn costs more stretch.
    const scale = 0.28;
    const stand = measured(0.7);
    const waist = { x: 0, y: scale * WAIST.y, z: 0 };
    const set = AutoMovieArchetypeUnderwear.draft(undefined, {
      ...WORN, spacing: 0.015, cut: AutoMovieArchetypeUnderwear.SPORTS_CUT,
      measures: {
        ...WORN.measures,
        waist: scale * MEASURES.waist, hips: scale * MEASURES.hips, seat: scale * MEASURES.seat,
        upperLeg: scale * MEASURES.upperLeg, waistToHips: scale * MEASURES.waistToHips,
        waistToSeat: scale * MEASURES.waistToSeat, waistToUpperLeg: scale * MEASURES.waistToUpperLeg,
        // Allow six millimetres over the vertical drop for the curve at the side.
        waistToSeatSide: scale * (MEASURES.waistToSeat + 0.006),
        crossSeam: scale * MEASURES.crossSeam, crossSeamFront: scale * MEASURES.crossSeamFront,
      },
      support: { ...WORN.support, at: waist, fabric: SPORTS_JERSEY },
    }, { ...BOTH, top: "none" });
    const stack = AutoMovieArchetypeDressing.draft(undefined, {
      id: "sports", layers: set.layers, deviation: SPORTS_JERSEY.thickness / 4,
      wearer: {
        type: "surface", indices: stand.indices, joints: {}, sections: { waist },
        positions: Float64Array.from(stand.positions, (value) => scale * value),
      },
    });
    const result = archetypeFamilyCompiler.model.product(stack, { type: "layers" });
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    assert.deepEqual(result.warnings ?? [], []);
    assert.deepEqual(result.value.map(({ id }) => id), ["boxerBriefs"]);
    assert.equal(result.value[0]!.support.stretch, 0.5);
  });

  const measuredFork: AutoMovieArchetypeUnderwear.IParams = {
    ...WORN, spacing: 0.015,
    measures: {
      ...WORN.measures, hips: 0.71845, seat: 0.87367, upperLeg: 0.52317,
      waistToHips: 0.10023, waistToSeat: 0.20047, waistToSeatSide: 0.20626,
      waistToUpperLeg: 0.27447, crossSeam: 0.69137, crossSeamFront: 0.33094,
    },
    cut: { boxerBriefs: { hips: 0.94, leg: 0.95, height: 0.94 } },
  };

  test("walks each back fork against the front and inset without hidden ease", (): void => {
    for (const params of [PARAMS, WORN, measuredFork]) {
      const { garment } = AutoMovieArchetypeUnderwear.draft(undefined, params, {
        ...BOTH, top: "none",
      }).layers[0]!;
      const forks = garment.seams.filter(({ id }) => id.endsWith(".crotch"));
      assert.deepEqual(forks.map(({ ease }) => ease), [0, 0]);
      const cut = cutGarment(garment);
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      const { pattern, solution } = cut.value;
      for (const side of ["left", "right"]) {
        const front = pattern.panels.find((panel) => panel.id === `${side}.front`)!;
        const { points } = front.edges.find((edge) => edge.id === "tusk")!;
        const width: number = Math.abs(points[0]!.x - points.at(-1)!.x);
        assert.ok(Math.abs(width + solution.tipShort!) < 1e-12);
      }
    }
  });

  test("resolves both sides of the fork within the space between the inner thighs", (): void => {
    // Apply the tighter clearance from the two failed adult rest fits to
    // this measured cut. The skin normal crosses the midline and reaches
    // the opposite thigh after 12.46 mm. The first stitch must let the cloth
    // turn within the lateral part of that gap, even on the 15 mm mesh.
    const room = 0.0124568 * 0.550013 - 0.000272;
    const { garment } = AutoMovieArchetypeUnderwear.draft(undefined, measuredFork, {
      ...BOTH, top: "none",
    }).layers[0]!;
    const cut = cutGarment(garment);
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { topology } = cut.value;
    assert.ok(topology);
    for (const side of ["left", "right"]) {
      const seam: (typeof topology.seams)[number] = topology.seams.find(
        ({ id }) => id === `${side}.crotch`,
      )!;
      const offsets: number[] = seam.b
        .filter((row: number) => topology.panels[row] === `${side}.front`)
        .map((row: number) => Math.abs(topology.flat[row]!.x))
        .sort((a: number, b: number) => a - b);
      assert.equal(offsets[0], 0);
      assert.ok(offsets[1]! > 0 && offsets[1]! < room, JSON.stringify({ side, offsets, room }));
    }
  });

  test("sews each measured half of the cross seam from the held waist to the fork", (): void => {
    // The same seat and leg can have different front and back rises.
    for (const crossSeamFront of [0.33094, 0.34568, 0.355]) {
      const measures = {
        ...WORN.measures, hips: 0.71845, seat: 0.87367, upperLeg: 0.52317,
        waistToHips: 0.10023, waistToSeat: 0.20047, waistToSeatSide: 0.20626,
        waistToUpperLeg: 0.27447, crossSeam: 0.69137, crossSeamFront,
      };
      const reduction = 0.94;
      const set = AutoMovieArchetypeUnderwear.draft(undefined, {
        ...WORN, spacing: 0.015, measures,
        cut: { boxerBriefs: { hips: 0.94, height: reduction, leg: 0.95 } },
      }, { ...BOTH, top: "none" });
      const result = cutGarment(set.layers[0]!.garment);
      assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
      const { holds, pattern, topology } = result.value;
      assert.ok(topology);
      const level = holds[0]!.level!;
      for (const panel of pattern.panels) {
        const ends = panel.edges.find(({ id }) => id === "centre")?.points;
        if (!ends) continue;
        const seam = Math.abs(ends[0]!.y - ends.at(-1)!.y);
        const tape = panel.id.endsWith(".front") ? crossSeamFront : measures.crossSeam - crossSeamFront;
        assert.ok(Math.abs(seam - reduction * (tape + level)) < 1e-9, JSON.stringify({ seam, tape, level }));
      }
      assert.equal(pattern.panels.filter(({ edges }) => edges.some(({ id }) => id === "centre")).length, 4);
      for (const seam of topology.seams)
        for (const [i, row] of seam.a.entries())
          assert.equal(topology.particles[row], topology.particles[seam.b[i]!]);
    }
  });

  test("takes the high hip out of the seat width and drops each flank along the measured side", () => {
    for (const [rise, hips, seat, upperLeg, waistToHips, waistToSeat, waistToSeatSide, waistToUpperLeg, crossSeam] of [
      [0.1, 0.7264746, 0.8738126, 0.5195945, 0.1022337, 0.2044674, 0.2102887, 0.2724674, 0.6908142],
      [0.2, 0.8789603, 0.9928657, 0.6423421, 0.108381, 0.2167621, 0.220453, 0.2667621, 0.7369575],
      [0.1, 1.194974, 1.3200076, 0.8255844, 0.1219687, 0.2439374, 0.2483534, 0.3119374, 0.8938707],
      [0.2, 1.1802695, 1.1877437, 0.7467684, 0.061016, 0.1220319, 0.1222555, 0.1760319, 0.6156963],
      [0.1, 0.7573616, 0.9069438, 0.5430165, 0.1048916, 0.2097833, 0.2161248, 0.2837833, 0.7128831],
      [0.2, 0.9592001, 0.9966664, 0.5927728, 0.1196413, 0.2392826, 0.2401209, 0.2872826, 0.7910029],
      // Updated tapes from f565dad, Website job 162564727769.
      [0.1, 0.72647719, 0.87381552, 0.52159865, 0.1022337, 0.20446739, 0.21028458, 0.27246739, 0.69099338],
      [0.2, 0.87896459, 0.99287828, 0.64533501, 0.10838103, 0.21676205, 0.22045413, 0.26676205, 0.73674294],
      [0.1, 1.19495221, 1.32001339, 0.82816432, 0.12196872, 0.24393745, 0.24839351, 0.31193745, 0.89378956],
      [0.2, 1.18037857, 1.1877567, 0.74676972, 0.06101595, 0.1220319, 0.12225556, 0.1760319, 0.61568073],
      [0.1, 0.75736368, 0.90694312, 0.54566542, 0.10489164, 0.20978329, 0.21612587, 0.28378329, 0.71302165],
      [0.2, 0.95919987, 0.99666965, 0.58634526, 0.11964129, 0.23928259, 0.24012122, 0.28928259, 0.7917215],
    ] as const) {
      const set = AutoMovieArchetypeUnderwear.draft(undefined, {
        ...WORN, spacing: 0.02, cut: { boxerBriefs: { rise } },
        measures: { ...WORN.measures, hips, seat, upperLeg, waistToHips, waistToSeat, waistToSeatSide, waistToUpperLeg, crossSeam },
      }, { ...BOTH, top: "none" });
      const cut = cutGarment(set.layers[0]!.garment);
      assert.ok(cut.success, JSON.stringify({ hips, errors: cut.success ? [] : cut.errors }));
      const { solution, holds, topology, pattern } = cut.value;
      assert.ok(topology);
      assert.ok(Math.abs(holds[0]!.level! + waistToHips - rise * (waistToUpperLeg - waistToHips)) < 1e-9);
      assert.ok(Math.abs(solution.girth! - 2 * solution.hipIntake! - 0.97 * hips) < 1e-9);
      // Read the stitch lines after solving both hem corners.
      for (const panel of pattern.panels) {
        const flank = panel.id.endsWith(".side");
        if (!flank && !panel.id.endsWith(".back")) continue;
        const seam = panel.edges.find(({ id }) => id === (flank ? "back" : "side"))!;
        const seatPoint = seam.points.find(({ y }) => Math.abs(y + solution.seatDrop!) < 1e-9);
        assert.ok(seatPoint, panel.id);
        const rim = seam.points.find(({ y }) => y > 0)!;
        assert.ok(Math.abs(seatPoint.x - rim.x) < 1e-9);
        if (!flank) continue;
        // Mirroring reverses the edge coordinates but keeps declaration order.
        const darts = [...panel.darts!].sort((a, b) => a.from - b.from);
        assert.equal(darts.length, 2);
        const first = darts[0]!, second = darts[1]!;
        assert.ok(first.to < second.from);
        assert.ok(Math.abs((first.to - first.from) - (second.to - second.from)) < 1e-9);
        const edge = panel.edges.find(({ id }) => id === "waist")!.points;
        const start = edge[0]!, end = edge.at(-1)!;
        const intake = darts.reduce((sum, dart) => sum + (dart.to - dart.from), 0);
        const mouth = intake * AutoMovieGeometryMath.hypot(end.x - start.x, end.y - start.y);
        const lift = (start.y + end.y) / 2;
        const atHip = mouth * solution.seatDrop! / (solution.seatDrop! + lift);
        assert.ok(Math.abs(solution.girth! - 2 * atHip - 0.97 * hips) < 1e-9);
      }
      assert.ok(Math.abs(solution.outside! - solution.gusset! - 0.97 *
        (waistToUpperLeg - waistToHips + waistToSeatSide - waistToSeat)) < 1e-9);
      assert.ok(Math.abs(solution.height! - 0.97 * (crossSeam / 2 - waistToHips)) < 1e-9);
      const clear = Math.max(hips, seat) / (2 * Math.PI) + WORN.support.clearance;
      for (const [id, { translation, turn }] of Object.entries(cut.value.placements)) {
        assert.ok(Math.abs(holds[0]!.level! + translation.y + waistToHips) < 1e-9, id);
        if (id.endsWith(".side")) {
          const out = id.startsWith("left.") ? 1 : -1;
          assert.equal(turn.y, out * 90);
          assert.ok(out * translation.x > clear, id);
          const points = pattern.panels.find((p) => p.id === id)!.edges.find((e) => e.id === "waist")!.points;
          const flank = Math.abs(points.at(-1)!.x - points[0]!.x);
          assert.ok(Math.abs(2 * translation.z - flank) < 1e-9, id);
        } else {
          const sign = id.endsWith(".back") ? -1 : 1;
          assert.ok(sign * translation.z > clear, id);
        }
      }
      assert.deepEqual(topology.rims.map(({ names }) => names[0]).sort(), ["left.leg", "right.leg", "waist"]);
      for (const seam of topology.seams)
        for (const [i, row] of seam.a.entries()) assert.equal(topology.particles[row], topology.particles[seam.b[i]!]);
      for (const opening of ["left.leg", "right.leg"]) {
        let length = 0;
        for (const { edges } of pattern.panels)
          for (const edge of edges) {
            if (edge.opening !== opening) continue;
            for (let i = 1; i < edge.points.length; ++i) {
              const a = edge.points[i - 1]!, b = edge.points[i]!;
              length += AutoMovieGeometryMath.hypot(b.x - a.x, b.y - a.y);
            }
          }
        assert.ok(Math.abs(length - upperLeg * 0.97) < 1e-6, opening);
      }
    }
  });

  test("the close block checks both bounds of the band and the span of the armhole independently", (): void => {
    // At a back length of 420 mm the block puts the band 350 mm below the shoulder.
    // A 15 mm shorter front puts the 340 mm bust line at 355 mm on the back.
    // A 100 mm armpit rise instead puts the block hem at 354.2 mm with the bust at 335 mm.
    for (const [change, field] of [
      [{}, null],
      [{ shoulderToShoulder: 0.52 }, "shoulderToShoulder"],
      [{ hpsToBust: 0.34 }, "waistToUnderbust"],
      [{ hpsToBust: 0.32, waistToArmpit: 0.1 }, "waistToUnderbust"],
    ] as const) {
      const set = AutoMovieArchetypeUnderwear.draft(undefined,
        { ...WORN, measures: { ...WORN.measures, ...change } }, { ...BOTH, bottom: "none" });
      const result = cutGarment(set.layers[0]!.garment);
      if (field === null) assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
      else assertGarmentFields(result, [`$.measures.${field}`]);
    }
  });

  test("reports both invalid upper dimensions beside the cut and keeps the lower support independent", (): void => {
    // The pitch is 247.156 mm for a 242.5 mm quarter. The bust at
    // 335 mm fits above the 350 mm band, but the block hem at 354.2 mm does not.
    const params = {
      ...WORN, spacing: 0.02,
      measures: { ...WORN.measures, shoulderToShoulder: 0.52, hpsToBust: 0.32, waistToArmpit: 0.1 },
    };
    const pair = AutoMovieArchetypeUnderwear.draft(undefined, params, BOTH);
    const top = cutGarment(pair.layers[1]!.garment);
    assertGarmentFields(top, ["$.measures.shoulderToShoulder", "$.measures.waistToUnderbust"]);
    assert.ok(top.value?.topology);
    assert.ok(Math.abs(top.value.solution.pitch! - 0.247156) < 1e-12);
    assert.ok(Math.abs(top.value.solution.bandTop! - 0.3542) < 1e-12);
    assert.deepEqual(top.value.holds, []);
    for (const placement of Object.values(top.value.placements)) assert.equal(placement.around, undefined);
    const lower = AutoMovieArchetypeUnderwear.draft(undefined, {
      ...params, cut: { boxerBriefs: { rise: 0.2 } },
    }, { ...BOTH, top: "none" });
    const pelvis = pair.coverage.regions.find(({ name }) => name === "pelvis");
    assert.deepEqual(lower.coverage.regions, [pelvis]);
    assert.deepEqual(lower.coverage.standoff, { minimum: 0.0005, maximum: 0.005 });
    // The body drops 100 mm from the hips to the thigh. The flat cloth
    // follows the longer cross seam and is 145.5 mm deep below the hips.
    for (const [set, level, translation] of [[pair, -0.19, -0.01455], [lower, -0.18, -0.0291]] as const) {
      const bottom = cutGarment(set.layers[0]!.garment);
      assert.ok(bottom.success, bottom.success ? "" : JSON.stringify(bottom.errors));
      const { holds, placements, solution } = bottom.value;
      assert.equal(holds.length, 1);
      assert.equal(holds[0]!.opening, "waist");
      assert.ok(Math.abs(holds[0]!.level! - level) < 1e-12);
      assert.ok(Math.abs(solution.height! - 0.1455) < 1e-12);
      for (const placement of Object.values(placements)) {
        assert.equal(placement.around, undefined);
        assert.ok(Math.abs(placement.translation.y - translation) < 1e-12);
      }
    }
  });

  test("distinguishes a crossed armhole from a misplaced band whose cut is still available", (): void => {
    // Measured inputs from the failed scene builds on 7fee84d120f, in metres and degrees.
    // The first bust is only 9.354 mm above the waist, with the band starting 60.553 mm above it.
    // In the second the underarm falls 0.234 mm below the bust.
    const [low, crossed] = [
      {
        waist: 0.6100784282848171, chest: 0.6104494610075364, neck: 0.31987338302489315,
        shoulderToShoulder: 0.39943352836705437, shoulderSlopeFront: 31.228792477974114, shoulderSlopeBack: 22.163519033735497,
        hpsToBust: 0.3657382922507606, hpsToWaistFront: 0.37509235119386175, hpsToWaistBack: 0.36331934684293415,
        waistToArmpit: 0.20498807017638576, waistToHips: 0.09923877254179536,
      },
      {
        waist: 1.0825504488783286, chest: 1.3519519201995784, neck: 0.44825797253568767,
        shoulderToShoulder: 0.4411301633661764, shoulderSlopeFront: 29.817220866809624, shoulderSlopeBack: 23.89691945769248,
        hpsToBust: 0.3403740774991163, hpsToWaistFront: 0.5271656450796666, hpsToWaistBack: 0.39934696244368934,
        waistToArmpit: 0.19036524164349533, waistToHips: 0.11494462068427724,
      },
    ].map((measurements) => {
      const set = AutoMovieArchetypeUnderwear.draft(undefined, {
        ...WORN, measures: { ...WORN.measures, ...measurements }, spacing: 0.02,
      }, { ...BOTH, bottom: "none" });
      return cutGarment(set.layers[0]!.garment);
    });
    assert.ok(low && crossed);
    assertGarmentFields(low, ["$.measures.shoulderToShoulder", "$.measures.waistToUnderbust"]);
    assert.ok(low.value?.topology);
    const { solution } = low.value;
    assert.ok(solution.pitch! > solution.chestWidth!);
    assert.ok(solution.bustLevel! > solution.underbust!);
    assertGarmentFields(crossed, ["$.measures.waistToArmpit"]);
    assert.equal(crossed.value, null);
    assert.deepEqual(crossed.warnings?.map(({ path, reason }) => [path, reason]), [
      ["$.pieces[0].runs", "left.front crosses itself between edge 15 and edge 17"],
    ]);
  });

  test("an inverted band returns along the side within a fraction of a millimetre of the bust line", (): void => {
    // The height and width differences of the side seam on the revised measurements (986f88d4a95).
    // The third armhole already crosses on the outline, before a side can be sewn.
    for (const [drop, width, measures] of [
      [0.051183, 0.000062418, {
        waist: 0.6100841195570582, chest: 0.6104518239418016, neck: 0.31971723319182205,
        shoulderToShoulder: 0.3996975990215461, shoulderSlopeFront: 31.279052650074405, shoulderSlopeBack: 22.207469266563546,
        hpsToBust: 0.3657429452200777, hpsToWaistFront: 0.37509700416317887, hpsToWaistBack: 0.3632209927610827,
        waistToArmpit: 0.20498807017638576, waistToHips: 0.09923877254179536,
      }],
      [0.058996, 0.000174763, {
        waist: 0.6399156853811454, chest: 0.640945219811316, neck: 0.37713735846713503,
        shoulderToShoulder: 0.43095150655128045, shoulderSlopeFront: 30.436815050771504, shoulderSlopeBack: 22.458393422423946,
        hpsToBust: 0.3826140767611926, hpsToWaistFront: 0.3869533623171096, hpsToWaistBack: 0.3800137732317569,
        waistToArmpit: 0.21234065805188895, waistToHips: 0.10689435582135642,
      }],
      [0, 0, {
        waist: 1.0824053980430697, chest: 1.3469023826876045, neck: 0.44817982803475054,
        shoulderToShoulder: 0.44130020106360424, shoulderSlopeFront: 29.691014014658897, shoulderSlopeBack: 23.94590476016482,
        hpsToBust: 0.33732658269767035, hpsToWaistFront: 0.5241181502782206, hpsToWaistBack: 0.39965795182612235,
        waistToArmpit: 0.19036524164349533, waistToHips: 0.11494462068427724,
      }],
    ] as const) {
      const set = AutoMovieArchetypeUnderwear.draft(undefined, {
        ...WORN, measures: { ...WORN.measures, ...measures }, spacing: 0.02,
      }, { ...BOTH, bottom: "none" });
      const cut = cutGarment(set.layers[0]!.garment);
      if (drop === 0) {
        assertGarmentFields(cut, ["$.measures.waistToArmpit"]);
        assert.equal(cut.value, null);
        assert.deepEqual(cut.warnings?.map(({ path, reason }) => [path, reason]), [
          ["$.pieces[0].runs", "left.front crosses itself between edge 15 and edge 17"],
        ]);
        continue;
      }
      assertGarmentFields(cut, ["$.measures.shoulderToShoulder", "$.measures.waistToUnderbust"]);
      assert.ok(cut.value?.topology);
      const { edges } = cut.value.pattern.panels.find(({ id }) => id === "left.front")!;
      const side = edges.find(({ id }) => id === "side")!.points;
      const chest = edges.find(({ id }) => id === "side.chest")!.points;
      const hem = side[0]!, bust = side.at(-1)!;
      assert.ok(Math.abs(hem.y - bust.y - drop) < 1e-6);
      assert.ok(Math.abs(bust.x - hem.x - width) < 1e-8);
      assert.deepEqual(chest[0], bust);
      assert.ok(chest.at(-1)!.y > hem.y);
    }
  });

  test("keeps both sewn leg openings and the body support distinct from the length under the seat", (): void => {
    // Two sets of six cuts. Waist, rise share, support height and finished leg girth.
    // The last two lengths are rounded to micrometres. In each set only the fourth seat is narrower than the hips.
    for (const [waist, rise, height, girth, measures] of [
      // 7fee84d120f
      [1.0832635202208005, 0.1, 1.000949, 0.494291, {
        hips: 0.72795844873656, seat: 0.8725640799073239, upperLeg: 0.5095779247484148,
        waistToHips: 0.09923877254179536, waistToUpperLeg: 0.2684775450835907, crossSeam: 0.6855199737592297,
      }],
      [1.051610900284009, 0.2, 0.974513, 0.624505, {
        hips: 0.8827404226591379, seat: 0.9920575953978945, upperLeg: 0.643819258814904,
        waistToHips: 0.10837276234834692, waistToUpperLeg: 0.2647455246966939, crossSeam: 0.7403579166392129,
      }],
      [1.0742903579667669, 0.1, 0.97764, 0.793849, {
        hips: 1.2070443593901805, seat: 1.3190247509912598, upperLeg: 0.8184006349007114,
        waistToHips: 0.11494462068427724, waistToUpperLeg: 0.29788924136855466, crossSeam: 0.9246982626576055,
      }],
      [0.9403874801502177, 0.2, 0.973983, 0.72721, {
        hips: 1.2105319693515628, seat: 1.2099828564563027, upperLeg: 0.7497006515127015,
        waistToHips: 0.001005861967669941, waistToUpperLeg: 0.17401172393534003, crossSeam: 0.6192458619768898,
      }],
      [1.1850430972091504, 0.1, 1.096438, 0.512341, {
        hips: 0.754416604743538, seat: 0.9075875909071736, upperLeg: 0.528186744308133,
        waistToHips: 0.10689435582135642, waistToUpperLeg: 0.289788711642713, crossSeam: 0.7258073335152315,
      }],
      [1.0118685909405838, 0.2, 0.928568, 0.559525, {
        hips: 0.9587554955242353, seat: 0.9969308697372083, upperLeg: 0.576829675811589,
        waistToHips: 0.11762517937991723, waistToUpperLeg: 0.2892503587598344, crossSeam: 0.8025861951617481,
      }],
      // 986f88d4a95
      [1.0832635202208005, 0.1, 1.000749, 0.497473, {
        hips: 0.7279709973050554, seat: 0.8725705892506028, upperLeg: 0.5128586563942064,
        waistToHips: 0.09923877254179536, waistToUpperLeg: 0.2664775450835907, crossSeam: 0.6836555482305308,
      }],
      [1.051610900284009, 0.2, 0.974913, 0.622051, {
        hips: 0.883080555038498, seat: 0.9924669817417578, upperLeg: 0.6412900992611732,
        waistToHips: 0.10837276234834692, waistToUpperLeg: 0.2667455246966939, crossSeam: 0.741624970333766,
      }],
      [1.0742903579667669, 0.1, 0.97764, 0.798046, {
        hips: 1.2067275398465915, seat: 1.319019123074977, upperLeg: 0.8227279910700724,
        waistToHips: 0.11494462068427724, waistToUpperLeg: 0.29788924136855466, crossSeam: 0.9256165327579572,
      }],
      [0.9403874801502177, 0.2, 0.973983, 0.727232, {
        hips: 1.2100714569292932, seat: 1.2094760170716201, upperLeg: 0.7497237365924716,
        waistToHips: 0.001005861967669941, waistToUpperLeg: 0.17401172393534003, crossSeam: 0.6198846905843356,
      }],
      [1.1850430972091504, 0.1, 1.096438, 0.511387, {
        hips: 0.7544169228346066, seat: 0.9075865660868925, upperLeg: 0.5272034667162183,
        waistToHips: 0.10689435582135642, waistToUpperLeg: 0.289788711642713, crossSeam: 0.7258056647279991,
      }],
      [1.0098685909405838, 0.2, 0.927368, 0.562335, {
        hips: 0.959179107394468, seat: 0.9968588828549731, upperLeg: 0.5797271084575102,
        waistToHips: 0.11662517937991712, waistToUpperLeg: 0.2872503587598344, crossSeam: 0.8036205771991982,
      }],
    ] as const) {
      const set = AutoMovieArchetypeUnderwear.draft(undefined, {
        ...WORN, spacing: 0.02, measures: { ...WORN.measures, ...measures },
        support: { ...WORN.support, at: { x: 0, y: waist, z: 0 } },
        ...(rise === 0.2 && { cut: { boxerBriefs: { rise } } }),
      }, { ...BOTH, top: "none" });
      const cut = cutGarment(set.layers[0]!.garment);
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      const { pattern, topology, holds } = cut.value;
      assert.ok(topology);
      assert.equal(holds.length, 1);
      assert.equal(holds[0]!.opening, "waist");
      assert.ok(Math.abs(waist + holds[0]!.level! - height) < 1e-6, String(waist));
      assert.deepEqual(topology.rims.map(({ names }) => names[0]).sort(), ["left.leg", "right.leg", "waist"]);
      for (const seam of topology.seams)
        for (const [i, row] of seam.a.entries()) assert.equal(topology.particles[row], topology.particles[seam.b[i]!]);
      const edges = pattern.panels.flatMap((panel) => panel.edges);
      for (const opening of ["left.leg", "right.leg"]) {
        let length = 0;
        for (const edge of edges) {
          if (edge.opening !== opening) continue;
          for (let i = 1; i < edge.points.length; ++i) {
            const a = edge.points[i - 1]!, b = edge.points[i]!;
            length += AutoMovieGeometryMath.hypot(b.x - a.x, b.y - a.y);
          }
        }
        assert.ok(Math.abs(length - girth) < 1e-6, JSON.stringify({ opening, length, girth }));
      }
    }
  });

  test("ends the bra at the measured underbust", (): void => {
    for (const [waistToUnderbust, level] of [["block", 0.42 - 0.42 / 6], [0.08, 0.42 - 0.08]] as const) {
      const set = AutoMovieArchetypeUnderwear.draft(
        undefined,
        { ...PARAMS, measures: { ...PARAMS.measures, waistToUnderbust } }, { ...BOTH, bottom: "none" },
      );
      const cut = archetypeFamilyCompiler.model.product(set.layers[0]!.garment, { type: "cut" });
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
      const hem = cut.value.pattern.panels.find(({ id }) => id === "left.front")!.edges.find(({ id }) => id === "hem")!;
      assert.ok(hem.points.every(({ y }) => Math.abs(y + level) < 1e-12), JSON.stringify(hem.points));
    }
  });

  test("omits a garment chosen as none, leaving no layer to cover its region", (): void => {
    const skin: IAutoMovieDressingSurface = wearer();
    const bare = fitUnderwear(
      skin,
      PARAMS,
      { top: "none", bottom: "none", color: "#124155" },
    );
    assert.ok(bare.success, bare.success ? "" : JSON.stringify(bare));
    assert.equal(bare.value.layers.length, 0);
  });

  test("refuses negative stretch and clearance below half the fabric thickness", (): void => {
    const skin: IAutoMovieDressingSurface = wearer();
    for (const [change, field] of [
      [{ stretch: -0.1 }, "stretch"],
      [{ clearance: 0 }, "clearance"],
    ] satisfies [Partial<AutoMovieArchetypeUnderwear.IParams["support"]>, string][]) {
      const fit = fitUnderwear(
        skin,
        { ...PARAMS, support: { ...PARAMS.support, ...change } },
        BOTH,
      );
      assert.ok(!fit.success, field);
      assert.ok(
        fit.errors.some((error) => error.path === `$.layers[0].${field}`),
        `${field}: ${JSON.stringify(fit.errors)}`,
      );
    }
  });

  test("refuses an invalid underwear colour by its layer path", (): void => {
    const skin: IAutoMovieDressingSurface = wearer();
    const fit = fitUnderwear(skin, PARAMS, {
      ...BOTH,
      color: "not-a-colour",
    });
    assert.ok(!fit.success);
    assert.ok(
      fit.errors.some((error) => error.path === "$.layers[0].color"),
      JSON.stringify(fit.errors),
    );
  });

  test("reports both bust measures and the armholes they constrain before dressing", (): void => {
    const set: AutoMovieArchetypeUnderwear.ISet = AutoMovieArchetypeUnderwear.draft(undefined, {
      ...PARAMS,
      measures: { ...PARAMS.measures, chest: -0.5, hpsToBust: 0 },
    }, { ...BOTH, bottom: "none" });
    assertGarmentFields(cutGarment(set.layers[0]!.garment), [
      "$.measures.chest", "$.measures.hpsToBust",
      "$.measures.shoulderToShoulder", "$.measures.waistToArmpit",
    ]);
  });

  test("refuses impossible measures with their public fields", (): void => {
    const skin: IAutoMovieDressingSurface = wearer();
    const bad: ReturnType<typeof fitUnderwear> = fitUnderwear(
      skin,
      {
        ...PARAMS,
        measures: {
          ...PARAMS.measures,
          chest: -0.5,
          hpsToBust: 0,
        },
      },
      BOTH,
    );
    assert.ok(!bad.success);
    const paths: string[] = bad.errors.map((error: IAutoMovieCompilerFinding): string => error.path);
    assert.ok(paths.some((path: string): boolean => path.includes("chest")), paths.join(", "));
    assert.ok(paths.some((path: string): boolean => path.includes("hpsToBust")), paths.join(", "));
  });

  test("draws each garment by the author's own proportions", (): void => {
    const { BLOCKS } = AutoMovieArchetypeUnderwear;
    const [boxer, bra] = AutoMovieArchetypeUnderwear.draft(undefined, {
      ...PARAMS,
      block: { bra: { pitch: 0.95 }, boxerBriefs: { leg: { inset: 0.32, back: 0.33 } } },
    }, BOTH).layers.map(({ garment }) => archetypeFamilyCompiler.model.product(garment, { type: "cut" }));
    assert.ok(boxer?.success, JSON.stringify(boxer));
    assert.ok(bra?.success, JSON.stringify(bra));
    const { thigh, legBack, legSide, gusset, tipShort } = boxer.value.solution;
    assert.ok(Math.abs(legBack! / thigh! - 0.33) < 1e-12);
    // The side takes what the inset and the back leave.
    assert.ok(Math.abs(legSide! / thigh! - 0.35) < 1e-12);
    assert.ok(Math.abs(-tipShort! / gusset! - BLOCKS.boxerBriefs.tusk) < 1e-12);
    assert.ok(Math.abs(bra.value.solution.pitch! / bra.value.solution.shoulder! - 0.95) < 1e-12);
    const [briefs] = AutoMovieArchetypeUnderwear.draft(undefined, {
      ...PARAMS,
      block: { briefs: { back: { ...BLOCKS.briefs.back, plain: 1 } } },
    }, { ...BOTH, bottom: "briefs" }).layers;
    const cut = archetypeFamilyCompiler.model.product(briefs!.garment, { type: "cut" });
    assert.ok(!cut.success);
    assert.ok(cut.errors.some(({ path }) => path === "$.block.briefs.back.plain"), JSON.stringify(cut.errors));
  });
});
