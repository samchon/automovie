import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFilmCutMeasure,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICutView } from "./ICutView";

/**
 * How one camera sees two subjects.
 *
 * @reference [VisibilityAwareToricCamera](https://github.com/hehao98/VisibilityAwareToricCamera/blob/719145deed4cbefe25ba3010f0e438b155329549/Assets/Scripts/ToricSpace/Toric.cs#L203-L246): side about the line of two subjects
 * @reference [CamOn](https://github.com/paoloburelli/camon/blob/1b0778088b77e90cebdbdf86e46242be6b048eda/Assets/CamOn/Properties/RelativePosition.cs#L58-L106): order by intervals across the picture
 */
function arrangement(
  { camera, subjects, tolerance }: ICutView,
  first: string,
  second: string,
): IAutoMovieFilmCutMeasure.IArrangement {
  const a: ICutView.ISubject | null | undefined = subjects.get(first);
  const b: ICutView.ISubject | null | undefined = subjects.get(second);
  if (!camera || !a || !b) return { side: null, first: null };
  const x: number = b.centre.x - a.centre.x;
  const z: number = b.centre.z - a.centre.z;
  const length: number = Math.hypot(x, z);
  // Distance of the camera from the upright plane through both, positive on the right.
  const away: number =
    ((camera.z - a.centre.z) * x - (camera.x - a.centre.x) * z) / length;
  return {
    side: length <= tolerance || Math.abs(away) <= tolerance
      ? null
      : away > 0 ? "right" : "left",
    first: a.right < b.left ? first : b.right < a.left ? second : null,
  };
}

/** Compare the subjects that the shots on both sides of a cut declare. */
export function measureCut(
  outgoing: ICutView,
  incoming: ICutView,
): Pick<IAutoMovieFilmCutMeasure, "subjects" | "pairs"> {
  const ids: readonly string[] = [...outgoing.subjects.keys()].filter((id) =>
    incoming.subjects.has(id));
  return {
    subjects: ids.map((id): IAutoMovieFilmCutMeasure.ISubject => {
      const before: ICutView.ISubject | null = outgoing.subjects.get(id)!;
      const after: ICutView.ISubject | null = incoming.subjects.get(id)!;
      if (!before || !after)
        return { id, missing: before ? "incoming" : after ? "outgoing" : "both", size: null, turn: null };
      const from: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(outgoing.camera!, before.centre);
      const to: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(incoming.camera!, after.centre);
      return {
        id,
        missing: null,
        size: before.height > 0 && after.height > 0
          ? Math.log2(after.height / before.height)
          : null,
        turn: Math.atan2(
          AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(from, to)),
          AutoMovieGeometryVector3.dot(from, to),
        ),
      };
    }),
    pairs: ids.flatMap((a, i) =>
      ids.slice(i + 1).map((b): IAutoMovieFilmCutMeasure.IPair => ({
        a,
        b,
        outgoing: arrangement(outgoing, a, b),
        incoming: arrangement(incoming, a, b),
      }))),
  };
}
