import type { IAutoMovieModelShapeTube, IAutoMovieProfilePoint } from "@automovie/interface";

import { formDirections } from "../form-geometry/formDirections";

export function radialDirections(
  segments: number,
  arc: IAutoMovieModelShapeTube.IArc = { from: 0, to: 360 },
  radii: "vertex" | "face" = "vertex",
): IAutoMovieProfilePoint[] {
  if (segments * 3 > 0xffffffff) throw new RangeError("Angular resolution exceeds array capacity");
  const result: ReturnType<typeof formDirections> = formDirections({ ...arc, segments }, radii);
  if (!result.success) throw new RangeError(result.errors[0]!.reason);
  return result.value;
}
