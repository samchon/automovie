import type { IAutoMovieEnvironmentItem } from "@automovie/interface";
import type {
  IAutoMovieEnvironmentModel,
  IAutoMovieEnvironmentModule,
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { placeEnvironmentSpace } from "./placeEnvironmentSpace";
import { environmentFrameError } from "./requireEnvironmentFrame";

/**
 * Offer a supplied model as a reusable environment module.
 *
 * @param input Model and optional locally authored anchors, support and prop
 *   facts.
 * @returns A definition that places those records in the scope and frame
 *   assigned by the composer.
 */
export function environmentModel(
  input: IAutoMovieEnvironmentModel,
): IAutoMovieEnvironmentItem["use"] {
  const localAnchors: [string, IAutoMovieTransform][] = Object.entries(input.anchors ?? {});
  let anchorError: string | undefined;
  for (const [name, local] of localAnchors) {
    anchorError = environmentFrameError(local, `.anchors[${JSON.stringify(name)}]`);
    if (anchorError !== undefined) break;
  }
  return ({
    id,
    frame,
  }: IAutoMovieEnvironmentModule.IContext): IAutoMovieEnvironmentModule.IResult => {
    if (anchorError !== undefined) throw new Error(`${id}${anchorError}`);
    const model: IAutoMovieModel = { ...input.model, id };
    const anchors: Array<readonly [string, IAutoMovieTransform]> = [];
    for (const [name, local] of localAnchors) {
      anchors.push([name, AutoMovieArchetypeFrame.compose(frame, local)]);
    }
    const value = {
      models: [model],
      set: [
        {
          node: id,
          model: id,
          position: frame.translation,
          rotation: frame.rotation,
        },
      ],
      ...(anchors.length !== 0 ? { anchors: Object.fromEntries(anchors) } : {}),
      ...(input.space !== undefined
        ? { spaces: [placeEnvironmentSpace(id, input.space, frame)] }
        : {}),
      ...(input.prop !== undefined
        ? { props: [{ ...input.prop, node: id, model }] }
        : {}),
    };
    return { success: true, value };
  };
}
