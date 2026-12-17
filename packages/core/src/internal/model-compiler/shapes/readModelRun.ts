import type {
  IAutoMovieModelShapeStrut,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelContext } from "../IModelContext";
import { placeModelAnchor } from "../placeModelAnchor";
import { createModelBar, type IModelBar } from "./createModelBar";

/** The line between two anchors, in the model. */
export interface IModelRun {
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;

  /** Midway between them. */
  readonly middle: IAutoMovieVector3;

  /** Distance between them, metres. */
  readonly length: number;
}

/**
 * Read the line a part runs along whose X stays the model's lateral one.
 *
 * @throws {Error} If its ends meet or it runs along X, which leaves that X no
 *   direction square to it.
 */
export function readModelRun(
  context: IModelContext,
  shape: Pick<IAutoMovieModelShapeStrut, "from" | "to">,
): IModelRun {
  const from: IAutoMovieVector3 = placeModelAnchor(context, shape.from).position;
  const to: IAutoMovieVector3 = placeModelAnchor(context, shape.to).position;
  const bar: IModelBar = createModelBar(from, to);
  if (from.y === to.y && from.z === to.z)
    throw new Error("it runs along X, across which its width would lie");
  return { from, to, middle: bar.frame.position, length: bar.length };
}
