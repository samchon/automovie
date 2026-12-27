import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanError,
} from "@automovie/interface";

import { humanBodyBoxRange } from "../body-anatomy/body-box/humanBodyBoxRange";
import { humanParameterError } from "./humanParameterError";

/**
 * Compare taut tapes with their own light-contact calipers.
 *
 * The natural waist, the stylion wrist and the forearm, whose calipers lie at its
 * largest girth, each have a shared section. A bony
 * wrist caliper uses a different pressure and landmarks. Hip calipers and girth share the level of greatest
 * posterior projection, even when the thighs are wider below it. The chest
 * breadth bounds its tape alone, since a survey may take the depth at another breath.
 * A place on the body lies below every place that stands above it.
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
    "hipCircumference",
    "hipBreadth",
    "buttockDepth",
    "hipBreadth and buttockDepth at buttock height",
  );
  section(
    "wristCircumference",
    "wristSkinBreadth",
    "wristDepth",
    "wristSkinBreadth and wristDepth over stylion",
  );
  section(
    "forearmCircumference",
    "forearmBreadth",
    "forearmDepth",
    "forearmBreadth and forearmDepth at the largest girth of the forearm",
  );
  section(
    "chestCircumference",
    "chestBreadth",
    null,
    "chestBreadth at the chest",
  );
  for (const places of PLACES_DOWNWARD) {
    const stated: HeightField[] = places.filter(
      (key) => body[key] !== undefined,
    );
    stated.slice(1).forEach((below: HeightField, i: number): void => {
      const above: HeightField = stated[i]!;
      if (body[below]! < body[above]!) return;
      // The inseam and leg chains may share consecutive stated heights.
      if (contradictions.some(([a, b]) => a === above && b === below)) return;
      contradictions.push([above, below]);
      errors.push(
        humanParameterError(
          "constraint",
          `${path}.${below}`,
          `a height below ${above}, ${body[above]} mm`,
          `The place of ${below} lies below that of ${above}.`,
          body[below],
        ),
      );
    });
  }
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
    key: "waistCircumference" | "hipCircumference" | "wristCircumference" | "forearmCircumference" | "chestCircumference",
    across: "waistBreadth" | "hipBreadth" | "wristSkinBreadth" | "forearmBreadth" | "chestBreadth",
    through: "waistDepth" | "buttockDepth" | "wristDepth" | "forearmDepth" | null,
    protocol: string,
  ): void {
    const [girth, width, depth]: (number | undefined)[] = [
      body[key],
      body[across],
      through === null ? undefined : body[through],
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
        ...(through === null || depth === undefined ? [] : [through]),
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

type HeightField =
  | "stature" | "cervicaleHeight" | "sideNeckPointHeight" | "suprasternaleHeight" | "acromialHeight" | "axillaHeight"
  | "waistHeight" | "buttockHeight" | "glutealFurrowHeight" | "midpatellaHeight" | "calfHeight" | "inseam";

/** Places of the standing body, each list from above to below. */
const PLACES_DOWNWARD: readonly (readonly HeightField[])[] = [
  ["stature", "acromialHeight", "axillaHeight", "waistHeight", "buttockHeight", "glutealFurrowHeight", "midpatellaHeight", "calfHeight"],
  ["stature", "cervicaleHeight"],
  ["stature", "sideNeckPointHeight"],
  ["stature", "suprasternaleHeight"],
  // The inseam starts at the ankle, so the crotch lies higher still.
  ["stature", "waistHeight", "buttockHeight", "inseam"],
];
