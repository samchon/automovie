import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** ESTIMATE: the opening broadens towards the round rear and narrows towards the tip. */
const DROP: number = 0.28;
const POINTS: number = 40;

/** The opening in semiaxes, along and across. Its rear support and every loft row use these same rays. */
export const HUMAN_NOSTRIL_DROP: readonly AutoMovieVector2Tuple[] = Array.from(
  { length: POINTS },
  (_, i): AutoMovieVector2Tuple => {
    const angle: number = 2 * Math.PI * i / POINTS;
    const front: number = AutoMovieGeometryMath.cos(angle);
    return [front, AutoMovieGeometryMath.sin(angle) * (1 - DROP * front)];
  },
);
