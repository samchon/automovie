import type { IAutoMovieAppendServiceInsideSpace } from "@automovie/interface";

import { prepareServiceSpaces } from "./prepareServiceSpaces";

/** Append a placement violation where no declared space contains the point. */
export function appendServiceInsideSpace(
  props: IAutoMovieAppendServiceInsideSpace.IProps,
  spaces = prepareServiceSpaces(props.environment),
): void {
  if (![props.point.x, props.point.y, props.point.z].every(Number.isFinite)) {
    props.out.push("range", props.path, "service positions must be finite", props.point);
    return;
  }
  if (!props.spaceIds.has(props.space) || spaces.contains(props.space, props.point)) return;
  props.out.push(
    "type",
    props.path,
    `${props.subject} stands outside logical space "${props.space}"`,
    props.point,
  );
}
