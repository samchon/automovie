import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";

/**
 * Principal moments per kilogram of a form whose mass lies on its surface.
 *
 * Newton f895949fd4a4 newton/_src/geometry/inertia.py:169-205 takes a thin
 * spherical shell's moment about any diameter as 2/3 of its mass times its
 * radius squared.
 */
export function shellMoments({ solid }: IModelForm, part: string): IAutoMovieVector3 {
  if (solid?.kind !== "sphere") throw new RangeError(`No thin-shell law for the hollow part ${part}, which is no sphere`);
  const moment: number = 2 * solid.radius * solid.radius / 3;
  return { x: moment, y: moment, z: moment };
}
