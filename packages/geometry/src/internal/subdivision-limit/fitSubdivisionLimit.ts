import type {
  IAutoMovieFitSubdivisionLimit,
  IAutoMovieSubdivisionStencil,
} from "@automovie/interface";

import { solveSubdivisionLimit } from "./solveSubdivisionLimit";
import { stencilSubdivisionLimit } from "./stencilSubdivisionLimit";

/** Fit quad controls to Catmull-Clark limit targets. */
export function fitSubdivisionLimit(
  props: IAutoMovieFitSubdivisionLimit.IProps,
): IAutoMovieFitSubdivisionLimit.IResult {
  if (props.targets.length % 3 !== 0)
    throw new Error("subdivision limit targets must hold x, y, z triples");
  for (let i: number = 0; i < props.targets.length; ++i)
    if (!Number.isFinite(props.targets[i]))
      throw new Error(`subdivision limit target ${i} must be finite`);
  const count: number = props.targets.length / 3;
  const stencil: IAutoMovieSubdivisionStencil = stencilSubdivisionLimit(
    props.faces,
    count,
    props.creases,
  );
  const free: Uint8Array = Uint8Array.from(
    { length: count },
    (_: unknown, i: number): number => ((props.pinned?.[i] ?? false) ? 0 : 1),
  );
  const positions: number[] = new Array<number>(3 * count).fill(0);
  const residual: number = solveSubdivisionLimit({
    stencil,
    targets: props.targets,
    free,
    positions,
    scratch: new Float64Array(3 * count),
  });
  return { positions, residual };
}
