import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftSectionNative,
  IAutoMovieLoftViewRead,
  IAutoMovieResult,
  IAutoMovieViewChain,
  IAutoMovieViewConic,
} from "@automovie/interface";

import { AutoMovieCoreViewChain } from "../../../geometry/AutoMovieCoreViewChain";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { cartesian } from "./cartesian";
import { declares } from "./declares";
import { locate } from "./locate";
import { prepare } from "./prepare";
import { valued } from "./valued";

/**
 * Prepare a native section's point-only (`D0`) reader.
 *
 * Preserves exact branch selection, phase-speed positivity (`N x N' > 0`),
 * positive-norm refusal, and signed-zero parity with `phase(inputs)` while
 * skipping second-order AD jets and phase tangents.
 */
export function point(
  inputs: IAutoMovieLoftViewRead.IValues,
): IAutoMovieResult<
  IAutoMovieLoftSectionNative.Reader<AutoMovieVector2Tuple>,
  IAutoMovieGeometryError,
  null
> {
  if (declares(inputs)) {
    const mapped: IAutoMovieResult<
      IAutoMovieViewChain.IFieldInput,
      IAutoMovieGeometryError,
      null
    > = valued(inputs);
    if (!mapped.success) return mapped;
    const section: IAutoMovieViewChain.ISection = AutoMovieCoreViewChain.of(
      AutoMovieCoreViewChain.primal(mapped.value),
    );
    if (section.fault !== null) return refuseGeometry("surface", section.fault);
    return {
      ...mapped,
      value(
        phi: number,
      ): IAutoMovieResult<AutoMovieVector2Tuple, IAutoMovieGeometryError, null> {
        const at: IAutoMovieViewChain.IRead | null = AutoMovieCoreViewChain.read(
          section,
          phi,
        );
        if (at === null)
          return refuseGeometry(
            "surface",
            "The split-quarter chain has no admitted phase reading.",
            { path: "$input.phase", value: phi },
          );
        const arc: IAutoMovieViewChain.IArc = section.arcs[at.index]!;
        const t: number = at.t;
        const u: number = 1 - t;
        const b0: number = u * u;
        const b1: number = 2 * arc.weight * u * t;
        const b2: number = t * t;
        const nx: number =
          b0 * arc.start[0] + b1 * arc.control[0] + b2 * arc.end[0];
        const ny: number =
          b0 * arc.start[1] + b1 * arc.control[1] + b2 * arc.end[1];
        const db0: number = -2 * u;
        const db1: number = 2 * arc.weight * (u - t);
        const db2: number = 2 * t;
        const ntx: number =
          db0 * arc.start[0] + db1 * arc.control[0] + db2 * arc.end[0];
        const nty: number =
          db0 * arc.start[1] + db1 * arc.control[1] + db2 * arc.end[1];
        if (nx * nty - ny * ntx <= 0)
          return refuseGeometry(
            "surface",
            "The split-quarter chain has no admitted phase reading.",
            { path: "$input.phase", value: phi },
          );
        const px: number = at.point[0];
        const py: number = at.point[1];
        const normSq: number = px * px + py * py;
        if (!(normSq > 0) && Math.hypot(px, py) <= 0)
          return refuseGeometry(
            "surface",
            "The native primal point has no positive norm.",
            { path: "$input.point", value: at.point },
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
  return {
    ...prepared,
    value(
      phi: number,
    ): IAutoMovieResult<AutoMovieVector2Tuple, IAutoMovieGeometryError, null> {
      const ray: IAutoMovieResult<
        IAutoMovieViewConic.IRay,
        IAutoMovieGeometryError,
        null
      > = locate(geometry, phi);
      if (!ray.success) return ray;
      const p: [number, number] = cartesian(ray.value);
      const normSq: number = p[0] * p[0] + p[1] * p[1];
      if (!(normSq > 0) && Math.hypot(p[0], p[1]) <= 0)
        return refuseGeometry(
          "surface",
          "The native primal point has no positive norm.",
          { path: "$input.point", value: p },
        );
      return { success: true, value: p };
    },
  };
}
