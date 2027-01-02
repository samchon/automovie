import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveKnot } from "./ICurveKnot";

const VALUE_SCRATCH: Float64Array = new Float64Array(4);
const RATE_SCRATCH: Float64Array = new Float64Array(4);
let scratchInUse: boolean = false;

/** Read a curve at a second as seen from one side. */
export function readKnot(
  curve: IAutoMovieStagedCurve,
  second: number,
  side: AutoMovieCompilerSide,
): ICurveKnot {
  const width: number = curve.width;
  const useScratch: boolean = !scratchInUse && width <= 4;
  if (useScratch) scratchInUse = true;
  const valueBuf: Float64Array = useScratch ? VALUE_SCRATCH : new Float64Array(width);
  const rateBuf: Float64Array = useScratch ? RATE_SCRATCH : new Float64Array(width);
  try {
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      side,
      valueBuf,
      rateBuf,
    );
    if (width === 1) {
      return { second, value: [valueBuf[0]!], rate: [rateBuf[0]!] };
    }
    if (width === 3) {
      return {
        second,
        value: [valueBuf[0]!, valueBuf[1]!, valueBuf[2]!],
        rate: [rateBuf[0]!, rateBuf[1]!, rateBuf[2]!],
      };
    }
    if (width === 4) {
      return {
        second,
        value: [valueBuf[0]!, valueBuf[1]!, valueBuf[2]!, valueBuf[3]!],
        rate: [rateBuf[0]!, rateBuf[1]!, rateBuf[2]!, rateBuf[3]!],
      };
    }
    const value: number[] = new Array<number>(width);
    const rate: number[] = new Array<number>(width);
    for (let i: number = 0; i < width; ++i) {
      value[i] = valueBuf[i]!;
      rate[i] = rateBuf[i]!;
    }
    return { second, value, rate };
  } finally {
    if (useScratch) scratchInUse = false;
  }
}

export namespace readKnot {
  /** Read only the scalar component value of a width-1 curve with zero heap allocation. */
  export function scalarValue(
    curve: IAutoMovieStagedCurve,
    second: number,
    side: AutoMovieCompilerSide,
  ): number {
    const useScratch: boolean = !scratchInUse;
    if (useScratch) scratchInUse = true;
    const valueBuf: Float64Array = useScratch ? VALUE_SCRATCH : new Float64Array(1);
    try {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(
        curve,
        second,
        side,
        valueBuf,
        null,
      );
      return valueBuf[0]!;
    } finally {
      if (useScratch) scratchInUse = false;
    }
  }

  /** Read a curve's value and rate directly into caller-owned scratch buffers. */
  export function into(
    curve: IAutoMovieStagedCurve,
    second: number,
    side: AutoMovieCompilerSide,
    value: Float64Array,
    rate: Float64Array | null = null,
  ): void {
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      side,
      value,
      rate,
    );
  }
}
