import type {
  IAutoMovieArchetypeError,
  IAutoMovieCompiledModel,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPhysicalInertiaEntries } from "../../physical-inertia/IPhysicalInertiaEntries";
import { readPhysicalParallelAxisInertia } from "../../physical-inertia/readPhysicalParallelAxisInertia";
import { normalize } from "../../vectors/vector3/normalize";
import { createModelError } from "../createModelError";

/**
 * The moment of inertia of a compiled model at rest about a line.
 *
 * The central tensor is moved to a point of the line and read along it, which
 * is the diagonal entry a hinge there has in `mj_crb` of MuJoCo `da8449a12f`
 * (`src/engine/engine_core_smooth.c`).
 *
 * @param through A point of the line in the model's space, metres.
 * @param direction The line's direction; any length.
 * @returns The moment, kg m², or the findings.
 */
export function readModelMoment(
  model: Pick<IAutoMovieCompiledModel, "archetype" | "properties">,
  through: IAutoMovieVector3,
  direction: IAutoMovieVector3,
): IAutoMovieResult<number, IAutoMovieArchetypeError, null> {
  const errors: IAutoMovieArchetypeError[] = [];
  function refuse(axis: string, value: unknown, reason: string, fix: string): void {
    errors.push(
      createModelError({
        kind: "parameter",
        archetype: model.archetype,
        axis,
        value,
        reason,
        fix,
      }),
    );
  }
  if (model.properties === null)
    refuse(
      "physics",
      null,
      "a drawn-only model has no mass to turn",
      "read the moment of a model that declares its physics",
    );
  if (![through.x, through.y, through.z].every(Number.isFinite))
    refuse(
      "through",
      through,
      "the line's point is not finite",
      "give a finite point in the model's space",
    );
  if (
    ![direction.x, direction.y, direction.z].every(Number.isFinite) ||
    (direction.x === 0 && direction.y === 0 && direction.z === 0)
  )
    refuse(
      "direction",
      direction,
      "the line's direction is zero or not finite",
      "give a finite direction along the line",
    );
  if (errors.length !== 0) return { success: false, value: null, errors };

  const { mass, centerOfMass, inertia } = model.properties!;
  const { x, y, z }: IAutoMovieVector3 = normalize(direction);
  const moved: IPhysicalInertiaEntries = readPhysicalParallelAxisInertia(
    mass,
    centerOfMass,
    through,
  );
  return {
    success: true,
    value:
      (inertia.xx + moved[0]) * x * x +
      (inertia.yy + moved[4]) * y * y +
      (inertia.zz + moved[8]) * z * z +
      2 *
        ((inertia.xy + moved[1]) * x * y +
          (inertia.xz + moved[2]) * x * z +
          (inertia.yz + moved[5]) * y * z),
  };
}
