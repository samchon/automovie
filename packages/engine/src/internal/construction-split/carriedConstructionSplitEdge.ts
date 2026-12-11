import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type {
  IAutoMovieResult,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionBandEdge,
  IAutoMovieConstructionPortField,
  IAutoMovieSolidSurface,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { periodicConstructionPortField } from "../construction-port/periodicConstructionPortField";
import { invertConstructionRailPhase } from "../solid-construction/invertConstructionRailPhase";
import type { ICarriedConstructionSplitEdgeEdgeResult } from "./ICarriedConstructionSplitEdgeEdgeResult";
import { carrySurfaceConstructionSplitEdge } from "./carrySurfaceConstructionSplitEdge";

export function carriedConstructionSplitEdge(
  strip: IAutoMovieSolidSurface,
  length: number,
  child: IAutoMovieSolidSurface,
  rail: (psi: number) => [number, number, number],
  childPhases: readonly number[],
  start?: (clock: number) => IAutoMovieConstructionBandEdge.ILoopJet,
): IAutoMovieResult<IAutoMovieConstructionBandEdge, IAutoMovieGeometryError, null> {
  const n: number = childPhases.length;
  const turn: number = 2 * Math.PI;
  const sense: number = Math.sign(childPhases[n - 1]! - childPhases[0]!);
  const delta: IAutoMovieConstructionPortField.IField = periodicConstructionPortField(
    childPhases.map(
      (phase: number, k: number): number => phase - (sense * turn * k) / n,
    ),
  );
  if (
    !(
      sense !== 0 &&
      (sense > 0 ? 1 + delta.slopes[0] > 0 : 1 - delta.slopes[1] > 0)
    )
  )
    return refuseGeometry("construction", "the child's phase between the band's columns does not advance with its clock");

  /** Read the child's phase at a band clock with two derivatives. */
  function phase(c: number): [number, number, number] {
    const [x, x1, x2]: [number, number, number] = delta.at(c);
    return [sense * c + x, sense + x1, x2];
  }

  /** Read the child's rail point at a band clock with two derivatives. */
  function edge(c: number): ICarriedConstructionSplitEdgeEdgeResult {
    const [chi, chi1, chi2]: [number, number, number] = phase(c);
    const [r, r1, r2]: [number, number, number] = rail(chi);
    const j: IAutoMovieSolidSurface.IJet = child.jet(r, chi);
    const along: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.combine([
      [r1, j.u],
      [1, j.v],
    ]);
    const bend: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.combine([
      [r1 * r1, j.uu],
      [2 * r1, j.uv],
      [1, j.vv],
      [r2, j.u],
    ]);
    return {
      p: [j.p[0], j.p[1], j.p[2]],
      d1: AutoMovieEngineSolidVector.combine([[chi1, along]]),
      d2: AutoMovieEngineSolidVector.combine([
        [chi1 * chi1, bend],
        [chi2, along],
      ]),
    };
  }
  const value: IAutoMovieConstructionBandEdge = {
    surface: carrySurfaceConstructionSplitEdge(strip, length, edge, start),
    rail: (c: number): [number, number] => {
      const chi: number = phase(c)[0];
      return [rail(chi)[0], chi];
    },
    clock: (target: number): number =>
      invertConstructionRailPhase(phase, sense, turn, target),
  };
  return { success: true, value };
}
