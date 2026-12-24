import type {
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieMeshSweep,
  IAutoMovieResult,
  IAutoMovieSweep,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { countSweepLoopPoints } from "../mesh-sweep/countSweepLoopPoints";
import { meshSweep } from "../mesh-sweep/meshSweep";
import type { IFormBudget } from "./IFormBudget";
import { finishFormMesh } from "./finishFormMesh";
import { formCapacityFailure } from "./formCapacityFailure";

// Count actual loop widths before the sweep samples a single section.
// Each bridge adds two corners to an end polygon. Each smooth wall
// duplicates just its UV seam, while flat walls split every triangle.
export function sweepForm(
  props: IAutoMovieMeshSweep.IProps,
  budget: IFormBudget,
): IAutoMovieResult<IAutoMovieMesh, IAutoMovieGeometryError, null> {
  const first: IAutoMovieSweep.IParameterStation | undefined = props.sweep.stations[0];
  if (!first)
    return refuseGeometry("surface", "A sweep needs a section.", { path: "$input.sweep.stations" });
  const counts: ReturnType<typeof countSweepLoopPoints> = countSweepLoopPoints(
    props,
  );
  if (!counts.success) return counts;
  const rows: number = props.rows?.length ?? props.sweep.spine.points.length;
  const holes: number = first.holes?.length ?? 0;
  const width: number = counts.value.reduce(
    (sum: number, count: number): number => sum + count,
    0,
  );
  const walls: number = 6 * width * (rows - 1);
  const ends: number = props.caps === false ? 0 : 2;
  const failure: ReturnType<typeof formCapacityFailure> = formCapacityFailure(
    (props.shading === "smooth" ? rows * (width + holes + 1) : walls) + ends * width,
    walls + ends * 3 * (width + 2 * holes - 2),
    budget,
  );
  if (failure) return failure;
  const mesh: ReturnType<typeof meshSweep> = meshSweep(props);
  return mesh.success ? finishFormMesh(mesh.value) : mesh;
}
