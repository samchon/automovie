import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
} from "@automovie/interface";

import type { IAddedLayer } from "../frame-adding/IAddedLayer";
import { sumAdded } from "../frame-adding/sumAdded";
import type { IStated } from "../joint-keeping/IStated";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";

/**
 * Give the pose from which a target is solved once more, or `null` when its pose stands.
 *
 * The pose of a target is first solved as if there were no additions, because a freedom that
 * nobody has stated starts at rest and is drawn back to it. Then what is added there is put on
 * the answer. The second solve goes from here with no comfort and no guess. It takes back what
 * would move a contact or a wish, and everything else keeps its addition. When every addition
 * there is within the tolerance of its coordinate, nothing would be gained, and the pose stands.
 *
 * @param props.knot The answer of the first solve.
 * @param props.open What could move in it.
 * @param props.carried Freedoms whose additions were in the pose from which it started, since
 *   they were read from the movement as it is played.
 */
export function overTarget(props: {
  readonly added: Pick<IAddedLayer, "pieces" | "parts" | "tolerances">;
  readonly knot: Pick<ISolvedKnot, "second" | "pose">;
  readonly open: readonly IAutoMovieResolvedPart.IUnknown[];
  readonly carried: IStated;
}): IAutoMovieResolvedPose | null {
  const { added, knot, open, carried } = props;
  let isMoved: boolean = false;
  const bodies: readonly IAutoMovieResolvedPose.IBody[] = knot.pose.bodies.map((
    one,
  ): IAutoMovieResolvedPose.IBody => {
    const sum: ReturnType<typeof sumAdded> = sumAdded(added, one.body, knot.second, "left");
    const values: Float64Array = one.values.slice();
    if (sum !== null)
      for (const { body, coordinates } of open)
        if (body === one.body)
          for (const coordinate of coordinates)
            if (!carried(body, coordinate)) {
              isMoved ||= Math.abs(sum.values[coordinate]!) > added.tolerances[body]![coordinate]!;
              values[coordinate]! += sum.values[coordinate]!;
            }
    return { ...one, values, velocity: null, rates: null };
  });
  return isMoved ? { bodies } : null;
}
