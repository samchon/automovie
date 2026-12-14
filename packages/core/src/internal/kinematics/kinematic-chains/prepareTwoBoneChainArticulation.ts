import type {
  IAutoMovieTwoBoneArticulation,
  IAutoMovieTwoBoneChainArticulation,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITwoBoneChainPrepared } from "./ITwoBoneChainPrepared";
import type { ITwoBoneChainPreparedTarget } from "./ITwoBoneChainPreparedTarget";
import type { ITwoBoneSource } from "./ITwoBoneSource";
import type { ITwoBoneTarget } from "./ITwoBoneTarget";
import { prepareArticulateTwoBones } from "./prepareArticulateTwoBones";
import { prepareTwoBoneTarget } from "./prepareTwoBoneTarget";
import { readTwoBoneSource } from "./readTwoBoneSource";

export function prepareTwoBoneChainArticulation(
  props: Pick<
    IAutoMovieTwoBoneChainArticulation.IProps,
    "upper" | "lower" | "end"
  >,
): ITwoBoneChainPrepared | null {
  const source: ITwoBoneSource | null = readTwoBoneSource(props);
  if (source === null) return null;
  const target: (point: IAutoMovieVector3) => ITwoBoneTarget | null =
    prepareTwoBoneTarget(source);
  const articulate: (
    goal: ITwoBoneTarget,
    bendNormal?: IAutoMovieVector3,
  ) => IAutoMovieTwoBoneArticulation = prepareArticulateTwoBones(source);
  return {
    target: (
      point: IAutoMovieVector3,
    ): ITwoBoneChainPreparedTarget | null => {
      const goal: ITwoBoneTarget | null = target(point);
      return goal === null
        ? null
        : {
            solve: (
              bendNormal?: IAutoMovieVector3,
            ): IAutoMovieTwoBoneArticulation => articulate(goal, bendNormal),
          };
    },
  };
}
