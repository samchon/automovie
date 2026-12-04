import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanHeadInputs, IAutoMovieHumanParameters } from "@automovie/interface";
import { AutoMovieHumanBodyAnatomy } from "../../../generation/AutoMovieHumanBodyAnatomy";
import { AutoMovieHumanHeadInputs } from "../../../generation/AutoMovieHumanHeadInputs";

import { slider } from "./slider";

export function headInputs(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanHeadInputs {
  const anatomy: IAutoMovieHumanBodyMeasures =
    AutoMovieHumanBodyAnatomy.resolve(params);
  return AutoMovieHumanHeadInputs.of(
    params,
    anatomy,
    slider(params, "masculineFeminine"),
    slider(params, "fat"),
  );
}
