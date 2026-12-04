import type { AutoMovieVector3Tuple, IAutoMovieHumanLegAnkleSeam } from "@automovie/interface";
import { AutoMovieHumanPolarSection } from "../../../lofting/AutoMovieHumanPolarSection";
import { AutoMovieHumanLegSampling } from "../../../generation/AutoMovieHumanLegSampling";

export function lift(
  ring: IAutoMovieHumanLegAnkleSeam.LiftRing,
  centre: IAutoMovieHumanLegAnkleSeam.LiftCentre,
  world: readonly AutoMovieVector3Tuple[],
  level: number,
): number[] {
  return AutoMovieHumanLegSampling.PHASES.map((t: number): number => {
    const r: number = AutoMovieHumanPolarSection.radius(ring, centre, t);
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
