import type { AutoMovieCompiler } from "@automovie/compiler";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../package/SceneArchetype";

/**
 * Read the radius of a round ball from the model the scene places.
 *
 * @param ball The ball as the scene places it.
 * @param compiler The session to build its model in; one of its own when absent.
 * @returns The height of its middle over its lowest point, metres.
 */
export function ballRadius(
  ball: IPlaygroundComposition.IObject,
  compiler?: AutoMovieCompiler,
): number {
  return SceneArchetype.model(ball, undefined, compiler).affordance("grip").frame.translation.y;
}
