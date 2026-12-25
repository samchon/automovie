import type {
  IAutoMovieModelShapeTube,
  IAutoMovieVector2,
} from "@automovie/interface";

import { formDirections } from "../form-geometry/formDirections";
import { FormFailure } from "./FormFailure";

export function radialDirections(
  segments: number,
  arc: IAutoMovieModelShapeTube.IArc = { from: 0, to: 360 },
  radii: "vertex" | "face" = "vertex",
): IAutoMovieVector2[] {
  if (segments * 3 > 0xffffffff)
    throw new RangeError("Angular resolution exceeds array capacity");
  const result: ReturnType<typeof formDirections> = formDirections(
    { ...arc, segments },
    radii,
  );
  if (!result.success) throw new FormFailure("model.arc", result.errors);
  return result.value;
}
