import type {
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ILinePose } from "../model-lines/ILinePose";
import { invertFrame } from "../model-runtime/invertFrame";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import type { IRelationBody } from "./IRelationBody";

/** How a solid stands in a pose against its place at rest, in the model's frame. */
export function relationMotion(
  { carrier }: IRelationBody,
  pose: ILinePose,
): IAutoMovieTransform {
  if (carrier.type === "site") {
    const site: IAutoMovieModelPlace = pose.affordances[carrier.index]!;
    return site === carrier.rest
      ? identity()
      : compose(site.frame, invertFrame(carrier.rest.frame));
  }
  const part: IAutoMovieModelPart = pose.parts[carrier.index]!;
  return part === carrier.rest
    ? identity()
    : compose(
        part.transform ?? identity(),
        invertFrame(carrier.rest.transform ?? identity()),
      );
}
