import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieEntity,
  IAutoMovieResult,
} from "@automovie/interface";

import { withoutValue } from "../query-answer/withoutValue";

/** Prefer the physical rig. A scalar-joint model only needs its admitted link and site tables. */
export function movementEntity(
  request: IAutoMovieCompilerRequest,
  ref: IAutoMovieCompilerSelection<"model" | "supplied-model">,
): IAutoMovieResult<IAutoMovieEntity, IAutoMovieCompilerFinding, null> {
  const entity = request.model.product(ref, { type: "entity" });
  if (!entity.success) return withoutValue(entity);
  if (entity.value) return { success: true, value: entity.value };
  const joints = request.model.product(ref, { type: "joints" });
  if (!joints.success) return withoutValue(joints);
  const sites = request.model.product(ref, { type: "sites" });
  if (!sites.success) return withoutValue(sites);
  const rig = AutoMovieGeometryModel.movementRig(
    ref.id,
    joints.value,
    sites.value,
  );
  if (!rig.success || rig.value.bodies.length > 0 || joints.value.length > 0)
    return rig;
  const solids = request.model.product(ref, { type: "solids" });
  if (!solids.success) return rig;
  const parts = Object.keys(solids.value);
  const shapes = Object.values(solids.value).flat();
  if (!shapes.length) return rig;
  return {
    success: true,
    value: {
      ...rig.value,
      bodies: [{ link: "root", body: null, parts, shapes }],
    },
  };
}
