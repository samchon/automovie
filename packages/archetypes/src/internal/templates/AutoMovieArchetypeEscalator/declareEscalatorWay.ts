import type { IAutoMovieEnvironmentWay } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../../templates/architecture/AutoMovieArchetypeEscalator";

/** The middle line of the steps from landing to landing, in the direction of the band. */
export function declareEscalatorWay(props: AutoMovieArchetypeEscalator.IWayProps): IAutoMovieEnvironmentWay {
  return {
    id: props.id ?? "steps",
    from: props.lower,
    to: props.upper,
    points: [
      "lowerLanding",
      "lowerCurve",
      "inclineFoot",
      "inclineHead",
      "upperCurve",
      "upperLanding",
    ] as const,
    direction: props.runs === "up" ? "from-to" : "to-from",
    ...(props.height === undefined ? {} : { height: props.height }),
  };
}
