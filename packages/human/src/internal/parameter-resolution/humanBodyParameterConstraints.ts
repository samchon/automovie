import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanError,
} from "@automovie/interface";

import { humanBodyBoxRange } from "../body-anatomy/body-box/humanBodyBoxRange";
import { humanParameterError } from "./humanParameterError";

/**
 * Compare taut tapes with their own light-contact calipers.
 *
 * The natural waist and stylion wrist each have a shared section. A bony
 * wrist caliper uses a different pressure and landmarks. Hip breadth and
 * buttock depth need not share a plane, so no such bound applies there.
 */
export function humanBodyParameterConstraints(
  body: IAutoMovieHumanBodyAnatomy,
  path: string,
  errors: IAutoMovieHumanError[],
): void {
  section(
    "waistCircumference",
    body.waistBreadth,
    body.waistDepth,
    "waistBreadth and waistDepth at the natural waist",
  );
  section(
    "wristCircumference",
    body.wristSkinBreadth,
    body.wristDepth,
    "wristSkinBreadth and wristDepth over stylion",
  );
  if (
    body.crotchLength !== undefined &&
    body.posteriorCrotchLength !== undefined &&
    body.posteriorCrotchLength >= body.crotchLength
  )
    errors.push(humanParameterError(
      "constraint",
      `${path}.posteriorCrotchLength`,
      "a length below crotchLength",
      "The posterior arc is only part of crotchLength.",
      body.posteriorCrotchLength,
    ));

  /** Total variation bounds constrain the tape in a single plane. */
  function section(
    key: "waistCircumference" | "wristCircumference",
    width: number | undefined,
    depth: number | undefined,
    protocol: string,
  ): void {
    const girth: number | undefined = body[key];
    if (girth === undefined || (width === undefined &&
      depth === undefined))
      return;
    const complete: boolean = width !== undefined && depth !== undefined;
    const [min, max]: ReturnType<typeof humanBodyBoxRange> = humanBodyBoxRange(
      width ?? 0,
      depth ?? 0,
    );
    if (complete ? girth < min || girth > max : girth <= min)
      errors.push(humanParameterError(
        "constraint",
        `${path}.${key}`,
        complete ? `a girth in [${min}, ${max}] mm` : `a girth above ${min} mm`,
        `The tape must enclose ${protocol}.`,
        girth,
      ));
  }
}
