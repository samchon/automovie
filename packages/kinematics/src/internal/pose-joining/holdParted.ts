import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";

/** Let the links of a pose that came off stay where they are from a second on. */
export function holdParted(
  { parted }: IAutoMovieResolvedPose.IBody,
  start: number,
): Pick<IAutoMovieResolvedPieces, "parted"> {
  if (!parted?.length) return {};
  const interval = { start, end: start + 1 };
  return {
    parted: parted.map(({ link, frame: { position, rotation } }) => ({
      link,
      place: standCurve(
        "place",
        [position.x, position.y, position.z],
        interval,
      ),
      attitude: standCurve(
        "attitude",
        [rotation.x, rotation.y, rotation.z, rotation.w],
        interval,
      ),
    })),
  };
}
