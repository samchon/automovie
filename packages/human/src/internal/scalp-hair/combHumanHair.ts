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
  // out. Carry the crown whorl forward and down the sides. The tangent
  // around +Z points forward at the vertex and down on the forehead.
  // Vary the bearing within the launch cone independently of root placement.
  if (flow.spike > 0) {
    const front: number = Math.max(0, normal[0]);
    const fall: AutoMovieVector3Tuple = [normal[1] * front, -1, normal[1] * (1 - front)];
    const aim: AutoMovieVector3Tuple = Vector.combine([[1, fall], [1 - front, heading]]);
    const tangent: AutoMovieVector3Tuple = Vector.unit(
      Vector.sub(aim, Vector.scale(normal, Vector.dot(aim, normal))),
    ) ?? heading;
    const yaw: number = Math.atan(flow.spike) * (2 * ((comb.index * Math.SQRT2) % 1) - 1);
    heading = Vector.combine([
      [Math.cos(yaw), tangent],
      [Math.sin(yaw), Vector.cross(normal, tangent)],
    ]);
  }
  for (let k: number = 1; k <= comb.extent; ++k) {
    const incoming: AutoMovieVector3Tuple | undefined = k === 1 ? undefined : heading;
    const share: number = k / steps;
    const fall: number = (1 - 0.78 * flow.spike) *
      (0.18 + 0.62 * Math.min(1, 1.5 * share));
    const loft: number = flow.loft / Math.max(0.04, mean) *
      Math.max(0, 1 - 2.2 * share);
    const bent: AutoMovieVector3Tuple = Vector.combine([
      [1 - 0.35 * fall, heading],
      [loft, normal],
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
    // A short cut or the first steps of a longer one can be shorter than the
    // comb's halfway clearance. Demanding that gap immediately forces steps
    // straight out, erasing the sweep. Spread a buzz's rise over the cut and
    // keep a swept cut's rise within a natural launch slope along its arc.
    const clearance: number = flow.spike > 0
      ? Math.min(gap, share * length * flow.spike / Math.hypot(1, flow.spike))
      : Math.min(gap, 0.35 * share * length);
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
