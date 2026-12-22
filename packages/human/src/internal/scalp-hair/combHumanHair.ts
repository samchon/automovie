import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as Vector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanHairComb } from "./IHumanHairComb";
import type { IHumanHairFlow } from "./IHumanHairFlow";
import { aimHumanHairGrowth } from "./aimHumanHairGrowth";
import { clearHumanHairStep } from "./clearHumanHairStep";
import { launchHumanHair } from "./launchHumanHair";

/**
 * Comb one guide of a crop or short cut from its root to its length.
 *
 * Ported from the knot integration of `generate_procedural_groom`
 * (src/charbaby/hair/procedural_corpus.py at 047e164d, MIT, Copyright (c) 2026
 * charbaby contributors): each step bends the last direction toward the fall
 * with a weight that grows along the hair and shrinks with its spikes, lifts it
 * near the root, and routes hair in front of the face to its side of the
 * parting. The author's test keeps every strand on its root and outside the
 * head.
 *
 * Three things differ. The generated skin replaces the author's ellipsoid, so a
 * step also clears the ears. Each step keeps its exact length after a push, as
 * `generate_length_locked_combed_guides` in length_matrix_comb.py does. And
 * standing hair starts along the growth of `aimHumanHairGrowth`.
 *
 * @param cranium Head the guide stays outside.
 * @param flow Styled parting, sweep, spikes and loft.
 * @param comb Root, extent and steps.
 * @returns Points from root to tip, three numbers each.
 */
export function combHumanHair(
  cranium: IHumanHairCranium,
  flow: IHumanHairFlow,
  comb: IHumanHairComb,
): number[] {
  const { position, normal, length, mean, steps }: IHumanHairComb = comb;
  const { centre, breadth, depth, height }: IHumanHairCranium = cranium;
  const step: number = length / steps;
  const partJitter: number = flow.part === null
    ? 0
    : 0.18 * (2 * cellHash(
        Math.round(position[0] * 10000),
        Math.round(position[1] * 10000),
        Math.round(position[2] * 10000),
        53,
      ) - 1);
  const side: number = -(position[2] - centre[2]) - ((flow.part ?? 0) + partJitter) * breadth >= 0
    ? -1
    : 1;
  const points: number[] = [...position];
  let last: AutoMovieVector3Tuple = [...position];
  let heading: AutoMovieVector3Tuple;
  if (flow.spike > 0) {
    // A standing lock needs a footprint, so it starts along the growth and
    // rises by its clearance.
    const growth: AutoMovieVector3Tuple = aimHumanHairGrowth(cranium, position, normal);
    const yaw: number = 0.28 * (2 * ((comb.index * Math.SQRT2) % 1) - 1);
    heading = Vector.combine([
      [Math.cos(yaw), growth],
      [Math.sin(yaw), Vector.cross(normal, growth)],
    ]);
  } else heading = launchHumanHair(cranium, flow, position, normal);
  if (flow.spike === 0 && mean < 0.035) {
    // Stagger short swept guides slightly about the scalp normal so adjacent
    // cards interlock instead of opening parallel lanes from oblique angles.
    const outDot: number =
      heading[0] * normal[0] + heading[1] * normal[1] + heading[2] * normal[2];
    const tx: number = heading[0] - outDot * normal[0];
    const ty: number = heading[1] - outDot * normal[1];
    const tz: number = heading[2] - outDot * normal[2];
    const tLen: number = Math.hypot(tx, ty, tz);
    if (tLen > 0) {
      const yaw: number = 0.22 * (2 * ((comb.index * Math.SQRT2) % 1) - 1);
      const cy: number = Math.cos(yaw);
      const sy: number = Math.sin(yaw);
      const cx: number = normal[1] * tz - normal[2] * ty;
      const cz: number = normal[0] * ty - normal[1] * tx;
      const cny: number = normal[2] * tx - normal[0] * tz;
      const hx: number = outDot * normal[0] + cy * tx + sy * cx;
      const hy: number = outDot * normal[1] + cy * ty + sy * cny;
      const hz: number = outDot * normal[2] + cy * tz + sy * cz;
      const hLen: number = Math.hypot(hx, hy, hz);
      if (hLen > 0) heading = [hx / hLen, hy / hLen, hz / hLen];
    }
  }
  // Tangent-projected spatial-hash lock clumping
  // (SamG-Coder/HumanGenProc@63a1591eea, crates/body-render/src/pages/head_hair.rs:253-267, 421, MIT):
  // group nearby roots into coherent locks while keeping every root fixed on the scalp.
  const lockGather: AutoMovieVector3Tuple = clumpTangent(
    position,
    normal,
    centre,
    flow.spike > 0 ? 0.16 : 0.34,
  );
  // Neighbouring standing locks rise unequally, so their tips form no shell.
  const spikeFactor: number = flow.spike / Math.hypot(1, flow.spike) *
    (0.7 + 0.3 * ((comb.index * SQRT3) % 1));
  // The source turns 0.38 of the way to its aim at each of 19 steps. Another
  // step count keeps the same turn over the same length.
  const hold: number = AutoMovieGeometryMath.pow(0.62, 19 / steps);
  const loftScale: number = flow.spike > 0
    ? flow.loft / Math.max(0.04, mean)
    : (flow.loft * Math.min(1, mean / 0.045)) / Math.max(0.04, mean);
  const faceX: number = centre[0] + 0.55 * depth;
  const faceY: number = centre[1] + 0.4 * height;
  for (let k: number = 1; k <= comb.extent; ++k) {
    // The first step has to leave the root's own facet, or it could cut a sharp
    // turn of the skin beside the root.
    const incoming: AutoMovieVector3Tuple = k === 1 ? normal : heading;
    const share: number = k / steps;
    const fall: number = (1 - 0.78 * flow.spike) *
      (0.18 + 0.62 * Math.min(1, 1.5 * share));
    const loft: number = loftScale * Math.max(0, 1 - 2.2 * share);
    const clumpWeight: number = smooth(share / 0.7);
    const keep: number = 1 - 0.35 * fall;
    let bx: number = keep * heading[0] + loft * normal[0] + clumpWeight * lockGather[0];
    let by: number = keep * heading[1] + loft * normal[1] + clumpWeight * lockGather[1] - fall;
    let bz: number = keep * heading[2] + loft * normal[2] + clumpWeight * lockGather[2];
    if (flow.spike === 0 && last[0] > faceX && last[1] < faceY) {
      bz += 0.6 * side;
      bx -= 0.45;
      // Sweep the fringe across the brow before letting it drop beside
      // the ear. Keep the fall out of the central eye region.
      if (Math.abs(last[2] - centre[2]) < breadth)
        by = Math.max(0, by);
    }
    const bLen: number = Math.hypot(bx, by, bz);
    const ux: number = bLen > 0 ? bx / bLen : heading[0];
    const uy: number = bLen > 0 ? by / bLen : heading[1];
    const uz: number = bLen > 0 ? bz / bLen : heading[2];
    const hx: number = hold * heading[0] + (1 - hold) * ux;
    const hy: number = hold * heading[1] + (1 - hold) * uy;
    const hz: number = hold * heading[2] + (1 - hold) * uz;
    const hLen: number = Math.hypot(hx, hy, hz);
    if (hLen > 0) heading = [hx / hLen, hy / hLen, hz / hLen];
    const gap: number = breadth * (0.03 + 0.04 * Math.min(1, 2 * share)) +
      0.45 * flow.loft * Math.sin(Math.min(Math.PI * share, Math.PI / 2));
    // Spread a buzz's rise linearly over the cut and keep a swept cut's rise
    // low along its arc so cards lie broad-side over the scalp instead of
    // standing edge-on.
    const clearance: number = flow.spike > 0
      ? Math.min(gap, share * length * spikeFactor)
      : Math.min(gap, 0.35 * share * length);
    const next: AutoMovieVector3Tuple = clearHumanHairStep(
      cranium,
      last,
      [last[0] + step * heading[0], last[1] + step * heading[1], last[2] + step * heading[2]],
      step,
      clearance,
      clearance,
      incoming,
    );
    const dx: number = next[0] - last[0];
    const dy: number = next[1] - last[1];
    const dz: number = next[2] - last[2];
    const dLen: number = Math.hypot(dx, dy, dz);
    if (dLen > 0) heading = [dx / dLen, dy / dLen, dz / dLen];
    points.push(next[0], next[1], next[2]);
    last = next;
  }
  return points;
}

/**
 * Tangent-projected spatial-hash lock clumping vector
 * (`SamG-Coder/HumanGenProc@63a1591eea`, `pages/head_hair.rs:253-267`, MIT).
 */
function clumpTangent(
  position: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
  centre: AutoMovieVector3Tuple,
  gain: number,
): AutoMovieVector3Tuple {
  const size: number = 0.011;
  const rx: number = (position[0] - centre[0]) / size;
  const ry: number = (position[1] - centre[1]) / size;
  const rz: number = (position[2] - centre[2]) / size;
  const wx: number = 0.14 * Math.sin(0.9 * ry + 0.7 * rz);
  const wy: number = 0.14 * Math.sin(0.9 * rz + 0.7 * rx);
  const wz: number = 0.14 * Math.sin(0.9 * rx + 0.7 * ry);
  const ix: number = Math.round(rx + wx);
  const iy: number = Math.round(ry + wy);
  const iz: number = Math.round(rz + wz);
  const tx: number =
    centre[0] + (ix + 0.17 * (2 * cellHash(ix, iy, iz, 11) - 1)) * size;
  const ty: number =
    centre[1] + (iy + 0.17 * (2 * cellHash(ix, iy, iz, 23) - 1)) * size;
  const tz: number =
    centre[2] + (iz + 0.17 * (2 * cellHash(ix, iy, iz, 37) - 1)) * size;
  const dx: number = (tx - position[0]) / size;
  const dy: number = (ty - position[1]) / size;
  const dz: number = (tz - position[2]) / size;
  const dot: number = dx * normal[0] + dy * normal[1] + dz * normal[2];
  return [
    (dx - dot * normal[0]) * gain,
    (dy - dot * normal[1]) * gain,
    (dz - dot * normal[2]) * gain,
  ];
}

function cellHash(x: number, y: number, z: number, seed: number): number {
  let h: number =
    (Math.imul(x, 374761393) +
      Math.imul(y, 668265263) +
      Math.imul(z, 1442695041) +
      Math.imul(seed, 69069)) >>>
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const SQRT3: number = Math.sqrt(3);

function smooth(value: number): number {
  const t: number = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}
