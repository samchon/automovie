import type {
  IAutoMovieHumanHeadInputs,
} from "@automovie/interface";

import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { humanHeadInputsOf } from "../../head/head-inputs/humanHeadInputsOf";
import { humanBodyAnatomyAdiposity } from "../body-anatomy/humanBodyAnatomyAdiposity";
import type { IHumanBodyDefinition } from "../body-anatomy/IHumanBodyDefinition";
import { humanBodyAnatomySexCoordinate } from "../body-anatomy/humanBodyAnatomySexCoordinate";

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
 * @param definition Resolved body for this head.
 * @returns The head construction's inputs, world mm.
 */
export function humanBodyLawHeadInputs(
  definition: IHumanBodyDefinition,
): IAutoMovieHumanHeadInputs {
  const { params, measures: anatomy } = definition;
  return humanHeadInputsOf(
    params,
    anatomy,
    humanBodyAnatomySexCoordinate(anatomy),
    humanBodyAnatomyAdiposity(anatomy),
    humanHeadAnatomyResolve(params, anatomy),
  );
}
