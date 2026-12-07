import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLegAnkleSeam,
} from "@automovie/interface";

import { HUMAN_LEG_SAMPLING_PHASES } from "../../leg/leg-sampling/HUMAN_LEG_SAMPLING_PHASES";
import { humanPolarSectionRadius } from "../../loft-curves/polar-section/humanPolarSectionRadius";

/**
 * A ring's height off its plane at each canonical phase, read off its
 * nearest edge.
 *
 * @param ring The ring in the plane, `[x, z]`.
 * @param centre The centre the phases are read about.
 * @param world The ring's world points, one per ring point.
 * @param level Height of the plane.
 */
export function humanLegAnkleSeamLift(
  ring: IAutoMovieHumanLegAnkleSeam.LiftRing,
  centre: IAutoMovieHumanLegAnkleSeam.LiftCentre,
  world: readonly AutoMovieVector3Tuple[],
  level: number,
): number[] {
  return HUMAN_LEG_SAMPLING_PHASES.map((t: number): number => {
    const r: number = humanPolarSectionRadius(ring, centre, t);
    const x: number = centre[0] + r * Math.cos(t);
    const z: number = centre[1] + r * Math.sin(t);
    let best: number = Infinity;
    let height: number = level;
    ring.forEach((p: readonly [number, number], i: number): void => {
      const k: number = (i + 1) % ring.length;
      const q: readonly [number, number] = ring[k]!;
      const ex: number = q[0] - p[0];
      const ez: number = q[1] - p[1];
      const f: number = Math.min(
        1,
        Math.max(
          0,
          ((x - p[0]) * ex + (z - p[1]) * ez) / (ex * ex + ez * ez || 1),
        ),
      );
      const d: number = (p[0] + f * ex - x) ** 2 + (p[1] + f * ez - z) ** 2;
      if (d < best) {
        best = d;
        height = world[i]![1] + f * (world[k]![1] - world[i]![1]);
      }
    });
    return height - level;
  });
}
