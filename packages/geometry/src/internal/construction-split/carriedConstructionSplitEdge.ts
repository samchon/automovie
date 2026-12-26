import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionBandEdge,
} from "../../geometry/construction/IAutoMovieConstructionBandEdge";
import type {
  IAutoMovieConstructionPortField,
} from "../../geometry/construction/IAutoMovieConstructionPortField";
import type {
  IAutoMovieConstructionSkinCut,
} from "../../geometry/construction/IAutoMovieConstructionSkinCut";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryConstructionPortOperations from "../../operations/AutoMovieGeometryConstructionPortOperations";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import type { IPreparedConstructionSkinCut } from "../construction-skin/IPreparedConstructionSkinCut";
import { invertConstructionRailPhase } from "../solid-construction/invertConstructionRailPhase";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import type { ISplitEdgeLoopJet1 } from "./ISplitEdgeLoopJet1";
import { carrySurfaceConstructionSplitEdge } from "./carrySurfaceConstructionSplitEdge";

const periodicConstructionPortField = AutoMovieGeometryConstructionPortOperations.periodicConstructionPortField;
const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

export function carriedConstructionSplitEdge(
  strip: IAutoMovieSolidSurface,
  length: number,
  child: IAutoMovieSolidSurface,
  rail: IAutoMovieConstructionSkinCut.ICut["at"],
  childPhases: readonly number[],
  start?: IAutoMovieConstructionBandEdge.Loop,
  railReaders?: IPreparedConstructionSkinCut,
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

  /** Read the child's rail point at a band clock with two derivatives. */
  function edge(c: number): ReturnType<IAutoMovieConstructionBandEdge.Loop> {
    const [phaseCorrection, correctionFirst, correctionSecond] = delta.at(c);
    const chi: number = sense * c + phaseCorrection;
    const chi1: number = sense + correctionFirst;
    const chi2: number = correctionSecond;
    const root = rail(chi);
    if (!root.success) return root;
    const { station: r, first: r1, second: r2, skin } = root.value;
    const sampled = skin ? { ...root, value: skin } : child.jet(r, chi);
    if (!sampled.success) return sampled;
    const j: IAutoMovieSolidSurface.IJet = sampled.value;
    const along: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
      [r1, j.u],
      [1, j.v],
    ]);
    const bend: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
      [r1 * r1, j.uu],
      [2 * r1, j.uv],
      [1, j.vv],
      [r2, j.u],
    ]);
    return {
      ...sampled,
      value: {
        p: j.p,
        d1: AutoMovieGeometrySolidVector.combine([[chi1, along]]),
        d2: AutoMovieGeometrySolidVector.combine([
          [chi1 * chi1, bend],
          [chi2, along],
        ]),
      },
    };
  }
  const readChild1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = child.jet1;

  /** Read the child's rail point at a band clock with first derivative only (`D1`). */
  function edge1(
    c: number,
  ): IAutoMovieResult<ISplitEdgeLoopJet1, IAutoMovieGeometryError, null> {
    const [phaseCorrection, correctionFirst]: [number, number, number] =
      delta.at(c);
    const chi: number = sense * c + phaseCorrection;
    const chi1: number = sense + correctionFirst;
    if (railReaders !== undefined) {
      const root1 = railReaders.jet1At(chi);
      if (!root1.success) return root1;
      const { first: r1, jet1: j } = root1.value;
      const along: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine(
        [
          [r1, j.u],
          [1, j.v],
        ],
      );
      return {
        ...root1,
        value: {
          p: j.p,
          d1: AutoMovieGeometrySolidVector.combine([[chi1, along]]),
        },
      };
    }
    const root: ReturnType<IAutoMovieConstructionSkinCut.ICut["at"]> =
      rail(chi);
    if (!root.success) return root;
    const { station: r, first: r1 }: { station: number; first: number } =
      root.value;
    const sampled: IAutoMovieResult<
      ISolidSurfaceJet1,
      IAutoMovieGeometryError,
      null
    > = readChild1 !== undefined ? readChild1(r, chi) : child.jet(r, chi);
    if (!sampled.success) return sampled;
    const j: ISolidSurfaceJet1 = sampled.value;
    const along: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
      [r1, j.u],
      [1, j.v],
    ]);
    return {
      ...sampled,
      value: {
        p: j.p,
        d1: AutoMovieGeometrySolidVector.combine([[chi1, along]]),
      },
    };
  }
  function phaseValue(c: number): number {
    return sense * c + delta.at(c)[0];
  }
  const value: IAutoMovieConstructionBandEdge = {
    surface: carrySurfaceConstructionSplitEdge(
      strip,
      length,
      edge,
      start,
      edge1,
    ),
    rail(c: number): ReturnType<IAutoMovieConstructionBandEdge["rail"]> {
      const chi: number = phaseValue(c);
      if (railReaders !== undefined) {
        const root1 = railReaders.pointAt(chi);
        return root1.success
          ? { ...root1, value: { u: root1.value.station, v: chi } }
          : root1;
      }
      const root = rail(chi);
      return root.success
        ? { ...root, value: { u: root.value.station, v: chi } }
        : root;
    },
    clock: (target: number): number =>
      invertConstructionRailPhase(phaseValue, sense, turn, target),
  };
  return { success: true, value };
}
