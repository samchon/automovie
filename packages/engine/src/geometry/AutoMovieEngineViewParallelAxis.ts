import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieConstructionParallelAxis,
  IAutoMovieLoftSectionFrame,
  IAutoMovieResult,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
  IAutoMovieViewOutline,
  IAutoMovieViewParallelAxis,
} from "@automovie/interface";

import { AutoMovieEngineViewAxisJet } from "./AutoMovieEngineViewAxisJet";
import { AutoMovieEngineViewOutline } from "./AutoMovieEngineViewOutline";
import { AutoMovieEngineViewParameter } from "./AutoMovieEngineViewParameter";
import { AutoMovieEngineViewOutlineRead } from "./AutoMovieEngineViewOutlineRead";

/**
 * Parallel source planes: fixed chart axes translated by three admitted
 * source-coordinate curves, independent of the origin path's tangent.
 */
export namespace AutoMovieEngineViewParallelAxis {
  /** Admit fixed planes and their original coordinate curves. */
  export function create(
    origin: IAutoMovieViewParallelAxis.IOrigin,
    u: AutoMovieVector3Tuple,
    v: AutoMovieVector3Tuple,
  ): IAutoMovieResult<IAutoMovieViewAxis.IAxis> {
    const U: AutoMovieVector3Tuple = [...u];
    const V: AutoMovieVector3Tuple = [...v];
    const tolerance: number = 64 * Number.EPSILON;
    if (
      Math.abs(Math.hypot(...U) - 1) > tolerance ||
      Math.abs(Math.hypot(...V) - 1) > tolerance ||
      Math.abs(U[0] * V[0] + U[1] * V[1] + U[2] * V[2]) > tolerance
    )
      return {
        success: false,
        reason: "parallel chart directions must be unit and perpendicular",
      };
    const curves: IAutoMovieViewOutline.IOutline[] = [];
    for (const coordinate of ["x", "y", "z"] as const) {
      const source: IAutoMovieViewOutline.IResult =
        AutoMovieEngineViewOutline.create(origin[coordinate]);
      if (!source.success)
        return {
          success: false,
          reason: `parallel origin ${coordinate}: ${source.detail}`,
        };
      curves.push(source.value);
    }
    function at(station: number): IAutoMovieLoftSectionFrame {
      const point: AutoMovieVector3Tuple = [0, 0, 0];
      for (let c: number = 0; c < 3; c++) {
        const value: IAutoMovieResult<number> =
          AutoMovieEngineViewOutlineRead.value(curves[c]!, station);
        if (!value.success)
          throw new Error(`parallel origin ${c}: ${value.reason}`);
        point[c] = value.value;
      }
      return { origin: point, u: [...U], v: [...V] };
    }
    const value: IAutoMovieViewAxis.IAxis = {
      at,
      jet: (
        station: number,
        parameter?: IAutoMovieConstructionOutlineParameter,
      ): IAutoMovieViewAxisJet.IJet | null => {
        const point: AutoMovieVector3Tuple = [0, 0, 0];
        const first: AutoMovieVector3Tuple = [0, 0, 0];
        const second: AutoMovieVector3Tuple = [0, 0, 0];
        for (let c: number = 0; c < 3; c++) {
          const result: IAutoMovieResult<IAutoMovieViewOutline.IReading> =
            AutoMovieEngineViewOutlineRead.at(curves[c]!, station);
          if (!result.success) {
            const value: IAutoMovieResult<number> =
              AutoMovieEngineViewOutlineRead.value(curves[c]!, station);
            if (!value.success)
              throw new Error(`parallel origin ${c}: ${value.reason}`);
            return null;
          }
          const reading: IAutoMovieViewOutline.IReading = result.value;
          const transfer: [number, number] | null =
            AutoMovieEngineViewParameter.transferJet(
              curves[c]!.parameter,
              parameter,
              station,
            );
          if (transfer === null) return null;
          point[c] = reading.value;
          first[c] = reading.parameterJet[0] * transfer[0];
          second[c] =
            reading.parameterJet[1] * transfer[0] * transfer[0] +
            reading.parameterJet[0] * transfer[1];
        }
        return AutoMovieEngineViewAxisJet.fixed(
          { origin: point, u: [...U], v: [...V] },
          first,
          second,
        );
      },
    };
    return { success: true, value };
  }

  /**
   * Prepare the source axis from its authoritative metre declaration, retaining
   * that same declaration for tree serialization.
   */
  export function from(
    declaration: IAutoMovieConstructionParallelAxis,
  ): IAutoMovieResult<IAutoMovieViewAxis.IAxis> {
    const original: IAutoMovieConstructionParallelAxis = copy(declaration);
    const axis: IAutoMovieResult<IAutoMovieViewAxis.IAxis> = create(
      {
        x: AutoMovieEngineViewOutline.scale(original.origin.x, 1000, 1000),
        y: AutoMovieEngineViewOutline.scale(original.origin.y, 1000, 1000),
        z: AutoMovieEngineViewOutline.scale(original.origin.z, 1000, 1000),
      },
      [original.u.x, original.u.y, original.u.z],
      [original.v.x, original.v.y, original.v.z],
    );
    return !axis.success
      ? axis
      : { success: true, value: { ...axis.value, parallel: original } };
  }

  /**
   * Copy the actual declaration of an axis prepared by from; return null for an
   * arbitrary or other-kind axis.
   */
  export function source(
    axis: IAutoMovieViewAxis.IAxis,
  ): IAutoMovieConstructionParallelAxis | null {
    return axis.parallel === undefined ? null : copy(axis.parallel);
  }

  /*
   * Copy one source declaration without converting its metre units.
   *
   * Copies every coordinate knot list, parameter record and basis to isolate
   * retained metadata and returned declarations from caller mutation. No
   * numeric input is fitted, sampled or replaced. O(n) copying in coordinate
   * knot count produces fresh caller-owned curves and fixed-size basis records;
   * it cannot alias an earlier mutable ownership copy.
   */
  function copy(
    declaration: IAutoMovieConstructionParallelAxis,
  ): IAutoMovieConstructionParallelAxis {
    return {
      type: "parallel",
      origin: {
        x: AutoMovieEngineViewOutline.scale(declaration.origin.x, 1, 1),
        y: AutoMovieEngineViewOutline.scale(declaration.origin.y, 1, 1),
        z: AutoMovieEngineViewOutline.scale(declaration.origin.z, 1, 1),
      },
      u: { ...declaration.u },
      v: { ...declaration.v },
    };
  }
}
