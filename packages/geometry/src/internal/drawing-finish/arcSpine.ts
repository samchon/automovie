import type {
  IAutoMovieModelDrawingFinish,
  IAutoMovieSweepSpine,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { roundSegments } from "../model-form/roundSegments";
import type { IFinishRuler } from "./IFinishRuler";
import { SECTION_AXES } from "./SECTION_AXES";

/** The line of an arc, whose sections have its axis for their first one. */
export function arcSpine(
  { axis = "y", from, to, half = [1, 1] }: IAutoMovieModelDrawingFinish.IArc,
  ruler: IFinishRuler,
): Omit<IAutoMovieSweepSpine, "points"> & { points: IAutoMovieVector3[] } {
  if (to <= from || to - from > 360)
    throw new RangeError("An arc runs up from its first angle by at most a whole turn.");
  const [first, second] = SECTION_AXES[axis];
  const [a, b] = [ruler.across(half[0], first), ruler.across(half[1], second)];
  if (a <= 0 || b <= 0)
    throw new RangeError("An arc needs positive half axes.");
  const steps: number = roundSegments(Math.max(a, b), to - from);
  const place = (along: number, across: number): IAutoMovieVector3 =>
    ({ x: 0, y: 0, z: 0, [first]: along, [second]: across });
  const round = (degrees: number): readonly [cosine: number, sine: number] => {
    const angle: number = (degrees * Math.PI) / 180;
    return [cosBinary64(angle), sinBinary64(angle)];
  };
  const toward = (degrees: number): IAutoMovieVector3 => {
    const [cosine, sine] = round(degrees);
    return place(-a * sine, b * cosine);
  };
  return {
    points: Array.from({ length: steps + 1 }, (_, k): IAutoMovieVector3 => {
      const [cosine, sine] = round(from + ((to - from) * k) / steps);
      return place(a * cosine, b * sine);
    }),
    normal: { x: 0, y: 0, z: 0, [axis]: 1 },
    tangents: { start: toward(from), end: toward(to) },
  };
}
