import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryStationHermite } from "../../../geometry/curve/AutoMovieGeometryStationHermite";
import type { IAutoMovieStationHermite } from "../../../geometry/curve/IAutoMovieStationHermite";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftCoefficientSource } from "../../../geometry/loft/IAutoMovieLoftCoefficientSource";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import * as AutoMovieGeometryLoftChainSamplingOperations from "../../../operations/AutoMovieGeometryLoftChainSamplingOperations";
import * as AutoMovieGeometryLoftCoefficientSourceOperations from "../../../operations/AutoMovieGeometryLoftCoefficientSourceOperations";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometryStationHermiteOperations from "../../../operations/AutoMovieGeometryStationHermiteOperations";
import * as AutoMovieGeometrySurfaceFrameOperations from "../../../operations/AutoMovieGeometrySurfaceFrameOperations";
import { jet as readCapJet } from "../../loft/engineLoftCapRead/jet";
import { jet1 as readCapJet1 } from "../../loft/engineLoftCapRead/jet1";
import { jet as prepareSectionJet } from "../../loft/engineLoftSection/jet";
import { jet1 as prepareSectionJet1 } from "../../loft/engineLoftSection/jet1";
import type { IStation } from "./IStation";
import { liftFits } from "./liftFits";

const controls = AutoMovieGeometryLoftCoefficientSourceOperations.controls;
const readCoefficientWeights = AutoMovieGeometryLoftCoefficientSourceOperations.weights;
const admitLayerStation = AutoMovieGeometryLoftChainSamplingOperations.admitLayerStation;
const locateLayerBracket = AutoMovieGeometryLoftChainSamplingOperations.locateLayerBracket;
const flattenSectionFrame = AutoMovieGeometryStationHermiteOperations.flattenSectionFrame;
const readActualFrame = AutoMovieGeometrySurfaceFrameOperations.actual;
const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** Prepare a station's part of a jet up to `maxOrder`: section, plane and lift controls. */
export function stationOf(
  chain: IAutoMovieLoftChain,
  s: number,
  maxOrder: 1 | 2 = 2,
): IAutoMovieResult<IStation, IAutoMovieGeometryError, null> {
  if (maxOrder === 1) {
    const cap1: ReturnType<typeof readCapJet1> = readCapJet1(chain, s);
    if (!cap1.success) return cap1;
    if (cap1.value !== null)
      return {
        ...cap1,
        value: {
          controls: null,
          native: null,
          native1: cap1.value.native1,
          f: cap1.value.f,
        },
      };
  } else {
    const cap: ReturnType<typeof readCapJet> = readCapJet(chain, s);
    if (!cap.success) return cap;
    if (cap.value !== null)
      return { ...cap, value: { controls: null, ...cap.value } };
  }
  const admitted: ReturnType<typeof admitLayerStation> = admitLayerStation(
    chain,
    s,
  );
  if (!admitted.success) return admitted;
  const bracket: [number, number] = locateLayerBracket(chain.layers, s);
  const [lo, hi] = bracket;
  const a: IAutoMovieLoftChain.ILayer = chain.layers[lo]!;
  const b: IAutoMovieLoftChain.ILayer = chain.layers[hi]!;
  const H: number = b.y - a.y;
  const u: number = Math.min(1, Math.max(0, (s - a.y) / H));
  let native: IStation["native"] = null;
  let native1: IStation["native1"] = null;
  let preparedWarnings: readonly IAutoMovieGeometryError[] | undefined;
  if (maxOrder === 1) {
    const prepared1: ReturnType<typeof prepareSectionJet1> = prepareSectionJet1(
      chain,
      s,
      bracket,
    );
    if (!prepared1.success) return prepared1;
    native1 = prepared1.value;
    preparedWarnings = prepared1.warnings;
  } else {
    const prepared: ReturnType<typeof prepareSectionJet> = prepareSectionJet(
      chain,
      s,
      bracket,
    );
    if (!prepared.success) return prepared;
    native = prepared.value;
    preparedWarnings = prepared.warnings;
  }
  const hasNative: boolean = native !== null || native1 !== null;
  const orders: readonly (0 | 1 | 2)[] = maxOrder === 1 ? [0, 1] : [0, 1, 2];
  const frame: ReturnType<typeof readActualFrame> = readActualFrame(a, b, s);
  if (!frame.success)
    return preparedWarnings === undefined ? frame : {
      ...frame, warnings: [...preparedWarnings, ...(frame.warnings ?? [])],
    };
  const actual: typeof frame.value = frame.value;
  const w: number[][] = hasNative && actual !== null
    ? []
    : orders.map((order: 0 | 1 | 2): number[] =>
        AutoMovieGeometryStationHermite.weights(u, H, order, true),
      );

  // Section coefficients and plane up to the requested station derivative order.
  const n: number = chain.order;
  let section: IStation["controls"] = null;
  let lazy: boolean = false;
  if (!hasNative) {
    const source: IAutoMovieLoftCoefficientSource.IControls | null =
      controls(chain, s, bracket);
    const coefficientWeights: number[][] =
      source === null
        ? w
        : orders.map((order: 0 | 1 | 2): number[] =>
            readCoefficientWeights(source, order),
          );
    const ca: IAutoMovieStationHermite.IEnd = source?.a ?? {
      value: a.coefficients,
      slope: a.slopes,
      curvature: a.curvatures!,
    };
    const cb: IAutoMovieStationHermite.IEnd = source?.b ?? {
      value: b.coefficients,
      slope: b.slopes,
      curvature: b.curvatures!,
    };
    lazy =
      chain.basis === "spline" &&
      n > 0 &&
      a.coefficients.length === 2 * n &&
      b.coefficients.length === 2 * n &&
      liftFits(a, n) &&
      liftFits(b, n);
    const c: number[][] = coefficientWeights.map((x: number[]): number[] =>
      lazy
        ? new Array<number>(2 * n)
        : AutoMovieGeometryStationHermite.combine(ca, cb, x),
    );
    section = { a: ca, b: cb, weights: coefficientWeights, c };
  }
  let f: number[][];
  if (actual !== null) {
    f = [flattenSectionFrame(actual.value), flattenSectionFrame(actual.first)];
    if (maxOrder === 2) f.push(flattenSectionFrame(actual.second));
  } else {
    if (
      a.frame === undefined ||
      a.frameSlopes === undefined ||
      a.frameCurvatures === undefined ||
      b.frame === undefined ||
      b.frameSlopes === undefined ||
      b.frameCurvatures === undefined
    )
      return refuseGeometry(
        "surface",
        "The loft layer does not carry its frame jets.",
        { path: "$input.chain", value: chain.name },
      );
    const fa: IAutoMovieStationHermite.IEnd =
      AutoMovieGeometryStationHermite.frameEnd(a);
    const fb: IAutoMovieStationHermite.IEnd =
      AutoMovieGeometryStationHermite.frameEnd(b);
    f = w.map((x: number[]): number[] =>
      AutoMovieGeometryStationHermite.combine(fa, fb, x),
    );
  }
  const station: IStation = {
    controls: section,
    native,
    ...(native1 !== null ? { native1 } : {}),
    f,
  };
  if (lazy) station.filled = new Uint8Array(n);
  if (a.lift !== undefined || b.lift !== undefined) {
    const zero: number[] = new Array<number>(n).fill(0);
    const quintic: boolean =
      a.liftCurvatures !== undefined && b.liftCurvatures !== undefined;
    const ea: IAutoMovieStationHermite.IEnd = {
      value: a.lift ?? zero,
      slope: a.liftSlopes ?? zero,
      ...(quintic ? { curvature: a.liftCurvatures! } : {}),
    };
    const eb: IAutoMovieStationHermite.IEnd = {
      value: b.lift ?? zero,
      slope: b.liftSlopes ?? zero,
      ...(quintic ? { curvature: b.liftCurvatures! } : {}),
    };
    const weights: number[][] = orders.map((order: 0 | 1 | 2): number[] =>
      AutoMovieGeometryStationHermite.weights(u, H, order, quintic),
    );
    const rows: number[][] = weights.map((x: number[]): number[] => {
      if (lazy) return new Array<number>(2 * n);
      const row: number[] = AutoMovieGeometryStationHermite.combine(ea, eb, x);
      return [...row, ...row];
    });
    const U: AutoMovieVector3Tuple[] = f.map(
      (x: number[]): AutoMovieVector3Tuple => [x[3]!, x[4]!, x[5]!],
    );
    const W: AutoMovieVector3Tuple[] = f.map(
      (x: number[]): AutoMovieVector3Tuple => [x[6]!, x[7]!, x[8]!],
    );
    const directions: AutoMovieVector3Tuple[] = [
      AutoMovieGeometrySolidVector.cross(W[0]!, U[0]!),
      AutoMovieGeometrySolidVector.sum(
        AutoMovieGeometrySolidVector.cross(W[1]!, U[0]!),
        AutoMovieGeometrySolidVector.cross(W[0]!, U[1]!),
      ),
    ];
    if (maxOrder === 2)
      directions.push(
        AutoMovieGeometrySolidVector.sum(
          AutoMovieGeometrySolidVector.cross(W[2]!, U[0]!),
          AutoMovieGeometrySolidVector.scale(
            AutoMovieGeometrySolidVector.cross(W[1]!, U[1]!),
            2,
          ),
          AutoMovieGeometrySolidVector.cross(W[0]!, U[2]!),
        ),
      );
    station.lift = {
      a: ea,
      b: eb,
      weights,
      c: rows,
      directions,
    };
  }
  if (frame.warnings === undefined && preparedWarnings === undefined)
    return { success: true, value: station };
  return {
    success: true,
    value: station,
    warnings: [...(preparedWarnings ?? []), ...(frame.warnings ?? [])],
  };
}
