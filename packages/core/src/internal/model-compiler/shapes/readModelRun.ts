import type {
  IAutoMovieModelShapeStrut,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cross } from "../../vectors/vector3/cross";
import { subtract } from "../../vectors/vector3/subtract";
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
 * Read the line a part runs along whose X stays a stated direction.
 *
 * @param across The direction its X is made square to the line from, in the
 *   model's axes.
 * @throws {Error} If its ends meet or it runs along `across`, which leaves no
 *   direction square to it.
 */
export function readModelRun(
  context: IModelContext,
  shape: Pick<IAutoMovieModelShapeStrut, "from" | "to">,
  across: IAutoMovieVector3,
): IModelRun {
  const from: IAutoMovieVector3 = placeModelAnchor(context, shape.from).position;
  const to: IAutoMovieVector3 = placeModelAnchor(context, shape.to).position;
  const bar: IModelBar = createModelBar(from, to);
  const square: IAutoMovieVector3 = cross(across, subtract(to, from));
  if (square.x === 0 && square.y === 0 && square.z === 0)
    throw new Error("it runs along the direction its width would lie along");
  return { from, to, middle: bar.frame.position, length: bar.length };
}
