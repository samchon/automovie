import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanHeadInputsOf } from "../../head/head-inputs/humanHeadInputsOf";
import { humanBodyAnatomyResolve } from "../body-anatomy/humanBodyAnatomyResolve";
import { humanBodyLawSlider } from "./humanBodyLawSlider";

/**
 * The head's inputs of a person, as {@link calibrate} builds the head: the
 * head identity, stature, neck length (the control, else its default from the
 * cervicale height), infrathyroid girth, base tape and three resolved neck
 * landmark heights, common ankle-relative C7 and the sex and fat sliders.
 * These direct inputs need no crotch/leg construction. Front neck X is a
 * dependent point of the shared base-path family, not a supplied section
 * maximum. Named heights do not assert a horizontal base section. The
 * standalone head and body consume this same generating input boundary.
 *
 * @param params Public input.
 * @returns The head construction's inputs, world mm.
 */
export function humanBodyLawHeadInputs(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanHeadInputs {
  const anatomy: IAutoMovieHumanBodyMeasures =
    humanBodyAnatomyResolve(params);
  return humanHeadInputsOf(
    params,
    anatomy,
    humanBodyLawSlider(params, "masculineFeminine"),
    humanBodyLawSlider(params, "fat"),
  );
}
