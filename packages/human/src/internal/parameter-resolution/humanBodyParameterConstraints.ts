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
 *
 * @returns For every contradiction its fields, in the order of the group.
 */
export function humanBodyParameterConstraints(
  body: IAutoMovieHumanBodyAnatomy,
  path: string,
  errors: IAutoMovieHumanError[],
): readonly (readonly (keyof IAutoMovieHumanBodyAnatomy)[])[] {
  const contradictions: (keyof IAutoMovieHumanBodyAnatomy)[][] = [];
  section(
    "waistCircumference",
    "waistBreadth",
    "waistDepth",
    "waistBreadth and waistDepth at the natural waist",
  );
  section(
    "wristCircumference",
    "wristSkinBreadth",
    "wristDepth",
    "wristSkinBreadth and wristDepth over stylion",
  );
  if (
    body.crotchLength !== undefined &&
    body.posteriorCrotchLength !== undefined &&
    body.posteriorCrotchLength >= body.crotchLength
  ) {
    contradictions.push(["crotchLength", "posteriorCrotchLength"]);
    errors.push(
      humanParameterError(
        "constraint",
        `${path}.posteriorCrotchLength`,
        "a length below crotchLength",
        "The posterior arc is only part of crotchLength.",
        body.posteriorCrotchLength,
      ),
    );
  }
  return contradictions;

  /** Total variation bounds constrain the tape in a single plane. */
  function section(
    key: "waistCircumference" | "wristCircumference",
    across: "waistBreadth" | "wristSkinBreadth",
    through: "waistDepth" | "wristDepth",
    protocol: string,
  ): void {
    const [girth, width, depth]: (number | undefined)[] = [
      body[key],
      body[across],
      body[through],
    ];
    if (girth === undefined || (width === undefined &&
      depth === undefined))
      return;
    const complete: boolean = width !== undefined && depth !== undefined;
    const [min, max]: ReturnType<typeof humanBodyBoxRange> = humanBodyBoxRange(
      width ?? 0,
      depth ?? 0,
    );
    if (complete ? girth < min || girth > max : girth <= min) {
      contradictions.push([
        key,
        ...(width === undefined ? [] : [across]),
        ...(depth === undefined ? [] : [through]),
      ]);
      errors.push(
        humanParameterError(
          "constraint",
          `${path}.${key}`,
          complete
            ? `a girth in [${min}, ${max}] mm`
            : `a girth above ${min} mm`,
          `The tape must enclose ${protocol}.`,
          girth,
        ),
      );
    }
  }
}
