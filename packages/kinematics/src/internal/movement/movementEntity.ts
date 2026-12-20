import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding, IAutoMovieCompilerRequest, IAutoMovieCompilerSelection,
  IAutoMovieEntity, IAutoMovieResult,
} from "@automovie/interface";

/** Prefer the physical rig. A scalar-joint model only needs its admitted link and site tables. */
export function movementEntity(
  request: IAutoMovieCompilerRequest,
  ref: IAutoMovieCompilerSelection<"model" | "supplied-model">,
): IAutoMovieResult<IAutoMovieEntity, IAutoMovieCompilerFinding, null> {
  const entity = request.model.product(ref, { type: "entity" });
  if (!entity.success) return entity;
  if (entity.value) return { success: true, value: entity.value };
  const joints = request.model.product(ref, { type: "joints" });
  if (!joints.success) return joints;
  const sites = request.model.product(ref, { type: "sites" });
  if (!sites.success) return sites;
  return AutoMovieGeometryModel.movementRig(ref.id, joints.value, sites.value);
}
