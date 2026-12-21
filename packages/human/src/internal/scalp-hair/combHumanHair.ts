import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanHairComb } from "./IHumanHairComb";
import type { IHumanHairFlow } from "./IHumanHairFlow";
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
 * Two things differ. The generated skin replaces the author's ellipsoid, so a
 * step also clears the ears. And each step keeps its exact length after a push,
 * as `generate_length_locked_combed_guides` in length_matrix_comb.py does.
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
  const side: number = -(position[2] - centre[2]) - (flow.part ?? 0) * breadth >= 0
    ? -1
    : 1;
  const points: number[] = [...position];
  let last: AutoMovieVector3Tuple = [...position];
  let heading: AutoMovieVector3Tuple = launchHumanHair(
    cranium,
    flow,
    position,
    normal,
  );
  // A standing lock needs a footprint even when the launch points straight
  // out. Project the symmetric crown whorl and gravity onto the local tangent
  // plane, and keep a slight outward lift so early steps clear the convex
  // forehead without forcing card widths to narrow.
  if (flow.spike > 0) {
    const aim: AutoMovieVector3Tuple = Vector.combine([
      [0.65, [0, -1, 0]],
      [1, heading],
    ]);
    const projected: AutoMovieVector3Tuple = Vector.sub(
      aim,
      Vector.scale(normal, Vector.dot(aim, normal)),
    );
    const tangent: AutoMovieVector3Tuple =
      Vector.unit(projected) ??
      Vector.unit(Vector.sub([1, 0, 0], Vector.scale(normal, normal[0]))) ??
      heading;
    const yaw: number = 0.22 * (2 * ((comb.index * Math.SQRT2) % 1) - 1);
    const swept: AutoMovieVector3Tuple = Vector.combine([
      [Math.cos(yaw), tangent],
      [Math.sin(yaw), Vector.cross(normal, tangent)],
    ]);
    heading = Vector.unit(Vector.combine([[0.88, swept], [0.47, normal]])) ?? swept;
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
  for (let k: number = 1; k <= comb.extent; ++k) {
    const incoming: AutoMovieVector3Tuple | undefined = k === 1 ? undefined : heading;
    const share: number = k / steps;
    const fall: number = (1 - 0.78 * flow.spike) *
      (0.18 + 0.62 * Math.min(1, 1.5 * share));
    const loft: number = flow.loft / Math.max(0.04, mean) *
      Math.max(0, 1 - 2.2 * share);
    const clumpWeight: number = smooth(share / 0.7);
    const bent: AutoMovieVector3Tuple = Vector.combine([
      [1 - 0.35 * fall, heading],
      [loft, normal],
      [clumpWeight, lockGather],
    ]);
    bent[1] -= fall;
    if (flow.spike === 0 && last[0] > centre[0] + 0.55 * depth &&
      last[1] < centre[1] + 0.4 * height) {
      bent[2] += 0.6 * side;
      bent[0] -= 0.45;
      // Sweep the fringe across the brow before letting it drop beside
      // the ear. Keep the fall out of the central eye region.
      if (Math.abs(last[2] - centre[2]) < breadth)
        bent[1] = Math.max(0, bent[1]);
    }
    heading = Vector.unit(Vector.combine([
      [0.62, heading], [0.38, Vector.unit(bent) ?? heading],
    ])) ?? heading;
    const gap: number = breadth * (0.03 + 0.04 * Math.min(1, 2 * share)) +
      0.45 * flow.loft * Math.sin(Math.min(Math.PI * share, Math.PI / 2));
    // Rise on a square-root envelope so step 1 clears curved-forehead card
    // sagitta without pinching widths, while keeping final tip rise identical.
    const riseEnvelope: number = Math.sqrt(share);
    const clearance: number = flow.spike > 0
      ? Math.min(gap, riseEnvelope * length * flow.spike / Math.hypot(1, flow.spike))
      : Math.min(gap, 0.35 * riseEnvelope * length);
    const next: AutoMovieVector3Tuple = clearHumanHairStep(
      cranium,
      last,
      Vector.combine([
        [1, last],
        [step, heading],
      ]),
      step,
      clearance,
      clearance,
      incoming,
    );
    heading = Vector.unit(Vector.sub(next, last)) ?? heading;
    points.push(...next);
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

function smooth(value: number): number {
  const t: number = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}
