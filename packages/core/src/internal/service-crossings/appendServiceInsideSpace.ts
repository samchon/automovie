import type { IAutoMovieAppendServiceInsideSpace } from "@automovie/interface";

import { AutoMovieCoreProp } from "../../film/composition/AutoMovieCoreProp";

/** Append a placement violation where no declared space contains the point. */
export function appendServiceInsideSpace(
  props: IAutoMovieAppendServiceInsideSpace.IProps,
): void {
  if (!props.spaceIds.has(props.space)) return;
  if (
    AutoMovieCoreProp.propSpaceContainsBounds({
      environment: props.environment,
      space: props.space,
      bounds: { min: props.point, max: props.point },
    })
  )
    return;
  props.out.push(
    "type",
    props.path,
    `${props.subject} stands outside logical space "${props.space}"`,
    props.point,
  );
}
