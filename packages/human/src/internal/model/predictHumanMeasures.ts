import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { completeHumanMeasures } from "./completeHumanMeasures";

/** The measures that the surveys give a person of this sex and stature, of whom nothing else is known. */
export function predictHumanMeasures(
  { body }: Pick<IAutoMovieHumanParameters, "body">,
): Required<Pick<IAutoMovieHumanParameters, "body" | "head" | "extremities">> {
  const { sex, stature } = body.anatomy;
  const known: IAutoMovieHumanParameters["body"] = {
    anatomy: {
      ...(sex === undefined ? {} : { sex }),
      ...(stature === undefined ? {} : { stature }),
    },
  };
  const rest: ReturnType<typeof completeHumanMeasures> = completeHumanMeasures({
    body: known,
  });
  return {
    body: { anatomy: humanBodyAnatomyResolve({ body: known, ...rest }) },
    ...rest,
  };
}
