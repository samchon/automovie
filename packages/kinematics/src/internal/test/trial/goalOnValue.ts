import type { IAutoMovieInstantReference, IAutoMovieStagingGoal } from "@automovie/interface";


/** The wish that a coordinate lies within a spread of a value at one moment. */
export function goalOnValue(props: {
  readonly id: string;
  readonly at: IAutoMovieInstantReference;
  readonly body: string;
  readonly of: string;
  readonly axis: string;
  readonly value: number;
  readonly spread: number;
}): IAutoMovieStagingGoal {
  const { id, at, body, of, axis, value, spread } = props;
  return {
    type: "goal", id, when: { type: "moment", at },
    aim: {
      type: "measure",
      measure: { type: "coordinate", coordinate: { body, of, axis } },
      within: { least: value - spread, most: value + spread },
    },
  };
}
