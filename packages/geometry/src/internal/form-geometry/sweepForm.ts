import type {
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieMeshSweep,
  IAutoMovieResult,
  IAutoMovieSweep,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { SWEEP_RING_COLUMNS } from "../mesh-sweep/SWEEP_RING_COLUMNS";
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
  const first: IAutoMovieSweep.IStation | undefined = props.sweep.stations[0];
  const columns: number = props.columns ?? SWEEP_RING_COLUMNS;
  if (!first)
    return refuseGeometry("surface", "A sweep needs a section.", { path: "$input.sweep.stations" });
  if (!Number.isSafeInteger(columns) || columns < 3)
    return refuseGeometry("mesh", "Specify at least three whole columns.", {
      path: "$input.columns", value: columns,
    });
  const rows: number = props.rows?.length ?? props.sweep.spine.points.length;
  const holes: number = first.holes?.length ?? 0;
  let width: number = 0;
  for (const loop of [first.section, ...(first.holes ?? [])])
    width += props.sweep.correspondence === "parameter" && loop.type === "polygon"
      ? loop.points.length : columns;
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
