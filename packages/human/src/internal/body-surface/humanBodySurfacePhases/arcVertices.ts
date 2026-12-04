import type { IAutoMovieHumanBodySurfacePhases } from "@automovie/interface";
import { AutoMovieHumanBodySurfaceRead } from "../../../generation/AutoMovieHumanBodySurfaceRead";

export function arcVertices(
  ring: readonly number[],
  phases: readonly number[],
  arc: IAutoMovieHumanBodySurfacePhases.ArcVerticesArc,
): number[] {
  const [from, to]: [number, number] = arc;

  // A whole-period arc is a continuation event: the child takes every
  // vertex of the ring, which a forward distance of zero would lose.
  const width: number =
    to - from >= 2 * Math.PI - 1e-9
      ? 2 * Math.PI
      : AutoMovieHumanBodySurfaceRead.forward(from, to);

  // Phases are ascending in [0, 2pi); start at the arc's first vertex.
  const start: number = phases.findIndex(
    (t: number): boolean =>
      AutoMovieHumanBodySurfaceRead.circular(t, from) < 1e-9,
  );
  if (start < 0) throw new Error("Branch arc does not start on a vertex");

  const out: number[] = [];
  for (let k: number = 0; k < ring.length; k++) {
    const i: number = (start + k) % ring.length;
    if (
      AutoMovieHumanBodySurfaceRead.forward(from, phases[i]!) >
      width + 1e-9
    )
      break;
    out.push(ring[i]!);
  }
  return out;
}
