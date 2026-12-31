import type { IAutoMovieEnvironmentWay } from "@automovie/interface";

import type { AutoMovieArchetypeDrawbridge } from "../../../templates/architecture/AutoMovieArchetypeDrawbridge";

/** The middle line of the lowered leaf, which its joint opens and closes. */
export function declareDrawbridgeWay(props: AutoMovieArchetypeDrawbridge.IWayProps): IAutoMovieEnvironmentWay {
  return {
    id: props.id ?? "top",
    from: props.from,
    to: props.to,
    points: ["heel", "top", "toe"] as const,
    ...(props.height === undefined ? {} : { height: props.height }),
    ...(props.direction === undefined ? {} : { direction: props.direction }),
    joints: ["leaf"] as const,
  };
}
