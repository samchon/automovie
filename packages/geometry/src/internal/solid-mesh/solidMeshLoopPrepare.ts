import type {
  IAutoMovieSolidMesh,
  IAutoMovieSolidMeshLoop,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { solidCycleShift } from "../solid-cycle/solidCycleShift";
import type { ISolidMeshLoopState } from "./ISolidMeshLoopState";
import { solidMeshLoopDistance } from "./solidMeshLoopDistance";
import { solidMeshLoopKeeps } from "./solidMeshLoopKeeps";
import { solidMeshLoopState } from "./solidMeshLoopState";

export function solidMeshLoopPrepare(
  loops: readonly IAutoMovieSolidMesh.ILoop[],
  period: number | undefined,
): IAutoMovieSolidMeshLoop.Classifier {
  const raw: IAutoMovieSolidMeshLoop.Classifier = (
    u: number,
    v: number,
    jet: IAutoMovieSolidSurface.IJet,
    margin: number,
  ): boolean =>
    loops.every((l: IAutoMovieSolidMesh.ILoop): boolean =>
      solidMeshLoopKeeps(l, u, v, jet, margin, period),
    );
  if (period !== undefined && period <= 0) return raw;
  const states: ISolidMeshLoopState[] = loops.map(
    (loop: IAutoMovieSolidMesh.ILoop): ISolidMeshLoopState =>
      solidMeshLoopState(loop, period),
  );
  return (
    u: number,
    v: number,
    jet: IAutoMovieSolidSurface.IJet,
    margin: number,
  ): boolean => {
    const E: number = AutoMovieGeometrySolidVector.dot(jet.u, jet.u);
    const F: number = AutoMovieGeometrySolidVector.dot(jet.u, jet.v);
    const G: number = AutoMovieGeometrySolidVector.dot(jet.v, jet.v);
    const shear: number =
      E > 0 && G > 0 ? Math.abs(F) / Math.sqrt(E * G) : 1;
    const shearFactor: number = 1 - shear;
    const marginLimit: number = margin * margin * (1 + 1e-9);
    for (const state of states) {
      if (!state.side(u, v)) return false;

      // A point farther from the loop's chart box than the margin, by a
      // lower bound of the metric, is farther from every segment: with
      // `c = F / sqrt(E G)`, `E du^2 + 2 F du dv + G dv^2 >=
      // (1 - |c|) (E du^2 + G dv^2)`, and any offset to the loop has
      // `|du|`, `|dv|` at least the gaps to the box. The scan is skipped
      // only on a strict excess, so a tie still reads every segment.
      const box: readonly [number, number, number, number] = state.box;
      const gapU: number = Math.max(0, box[0] - u, u - box[1]);
      // An unbounded half width leaves no phase gap.
      const gapV: number = Math.max(
        0,
        Math.abs(
          solidCycleShift(v, box[2], period) - box[2],
        ) - box[3],
      );
      if (
        shearFactor * (E * gapU * gapU + G * gapV * gapV) >
        marginLimit
      )
        continue;
      if (
        solidMeshLoopDistance(state.chart, u, v, E, F, G, period, state.deltas) <
        margin
      )
        return false;
    }
    return true;
  };
}
