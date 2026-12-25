import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import { CHAIN_RAY_HIT } from "../../conic/engineViewChain/CHAIN_RAY_HIT";
import type { ICompiledChainSection } from "../../conic/engineViewChain/ICompiledChainSection";
import { locateCompiledArc } from "../../conic/engineViewChain/locateCompiledArc";
import { of as prepareChain } from "../../conic/engineViewChain/of";
import { solveCompiledArcRay } from "../../conic/engineViewChain/solveCompiledArcRay";
import { point as conicPoint } from "../../conic/engineViewConic/point";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { cartesian } from "./cartesian";
import { controls0 } from "./controls0";
import { declares } from "./declares";
import { prepare } from "./prepare";
import {
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../../binary64/binary64Operations";

/**
 * Prepare a native section's point-only (`D0`) reader.
 *
 * Preserves exact branch selection, phase-speed positivity (`N x N' > 0`),
 * positive-norm refusal, and signed-zero parity with `phase(inputs)` while
 * skipping second-order AD jets and phase tangents.
 */
export function point(
  inputs: IAutoMovieLoftViewRead.IValues,
  inspect?: (curve: IAutoMovieViewConic.ICurve) => void,
): IAutoMovieResult<
  IAutoMovieLoftSectionNative.Reader<AutoMovieVector2Tuple>,
  IAutoMovieGeometryError,
  null
> {
  if (declares(inputs)) {
    const mapped: IAutoMovieResult<
      IAutoMovieViewChain.IInput,
      IAutoMovieGeometryError,
      null
    > = controls0(inputs);
    if (!mapped.success) return mapped;
    const packed: IAutoMovieResult<ICompiledChainSection, IAutoMovieGeometryError, null> =
      prepareChain(mapped.value, true);
    if (!packed.success) return packed;
    const compiled: ICompiledChainSection = packed.value;
    const twoPi: number = 2 * Math.PI;
    const firstPhase: number = compiled.first;
    const arcCount: number = compiled.count;
    const spanStart: Float64Array = compiled.spanStart;
    let cursor: number = 0;
    return {
      ...mapped,
      value(
        phi: number,
      ): IAutoMovieResult<AutoMovieVector2Tuple, IAutoMovieGeometryError, null> {
        let offset: number = (phi - firstPhase) % twoPi;
        if (offset < 0) offset += twoPi;
        const p: number = firstPhase + offset;
        cursor = locateCompiledArc(spanStart, arcCount, p, cursor);
        if (
          !solveCompiledArcRay(compiled, cursor, p, cosBinary64(p), sinBinary64(p), true)
        )
          return refuseGeometry(
            "surface",
            "The split-quarter chain has no admitted phase reading.",
            { path: "$input.phase", value: phi },
          );
        const px: number = CHAIN_RAY_HIT.x;
        const py: number = CHAIN_RAY_HIT.y;
        const normSq: number = px * px + py * py;
        if (normSq <= 0 && hypotBinary64(px, py) <= 0)
          return refuseGeometry(
            "surface",
            "The native primal point has no positive norm.",
            { path: "$input.point", value: [px, py] },
          );
        return { success: true, value: [px, py] };
      },
    };
  }
  const prepared: IAutoMovieResult<
    IAutoMovieViewConic.ICurve,
    IAutoMovieGeometryError,
    null
  > = prepare(inputs);
  if (!prepared.success) return prepared;
  const geometry: IAutoMovieViewConic.ICurve = prepared.value;
  inspect?.(geometry);
  return {
    ...prepared,
    value(
      phi: number,
    ): IAutoMovieResult<AutoMovieVector2Tuple, IAutoMovieGeometryError, null> {
      const ray: Pick<IAutoMovieViewConic.IRay, "point" | "quarter"> | null =
        conicPoint(geometry, phi);
      if (ray === null)
        return refuseGeometry(
          "surface",
          "The native source has no admitted phase reading.",
          { path: "$input.phase", value: phi },
        );
      const p: [number, number] = cartesian(ray);
      const normSq: number = p[0] * p[0] + p[1] * p[1];
      if (normSq <= 0 && hypotBinary64(p[0], p[1]) <= 0)
        return refuseGeometry(
          "surface",
          "The native primal point has no positive norm.",
          { path: "$input.point", value: p },
        );
      return { success: true, value: p };
    },
  };
}
