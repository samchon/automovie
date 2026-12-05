
import type { IAutoMovieMotionHumanBody, IAutoMovieResolveCenterOfMass } from "@automovie/interface";
import { prepareHumanColliderMinima } from "../collider-placement/bounds/prepareHumanColliderMinima";
import type { IPreparedGymnasticsFrame } from "./IPreparedGymnasticsFrame";
import type { Query } from "./prepare-gymnastics-frame/Query";
import { preparePlacement } from "./prepare-gymnastics-frame/preparePlacement";
import type { IPlacement } from "./prepare-gymnastics-frame/IPlacement";

/**
 * Bind one unchanged body's mass/collider demand for changing joint-only flight
 * queries. Each query shares its actual canonical geometry between COM
 * placement and an optional floor reading, then releases that frame.
 * Parameter body: The plan's unchanged body.
 * Parameter model: The plan's unchanged physical mass model.
 * Returns: A reader of original joint-only demands and desired world COM in
 * metres, optionally borrowing its synchronous parent's exact FK source and
 * genuine ROM projector. Each result owns fresh COM-placed raw demands and a
 * floor reader of that same articulation.
 * At query time when limb/digit goals or a separate whole-body
 * rotation make the shape depend on its translation.
 */
export function prepareGymnasticsFrame(
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieResolveCenterOfMass.IModel,
): (...query: Query) => IPreparedGymnasticsFrame {
  const place: ReturnType<typeof preparePlacement> = preparePlacement(
    body,
    model,
    true,
  );
  const minimum: ReturnType<typeof prepareHumanColliderMinima> =
    prepareHumanColliderMinima(body);
  return (...query: Query): IPreparedGymnasticsFrame => {
    const { posture, bones }: IPlacement = place(...query);
    return { posture, floor: (): number => -minimum(bones)[0]! };
  };
}
