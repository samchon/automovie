import type {
  IAutoMovieHumanError,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { humanParameterError } from "./humanParameterError";

/** Enforce relationships between observations with compatible protocols. */
export function humanHeadParameterConstraints(
  head: Partial<IAutoMovieHumanHeadIdentity>,
  path: string,
  errors: IAutoMovieHumanError[],
): void {
  // The three lengths in each triple are Euclidean inter-landmark
  // distances. The triangle inequalities also hold after taking the same
  // bilateral mean on both tragion distances.
  const height: number | undefined = head.face?.nose?.height;
  triangle(
    "tragionSubnasaleDepth",
    height,
    head.tragionNasionDepth,
    "face.nose.height and tragionNasionDepth",
  );
  triangle(
    "tragionGnathionDepth",
    head.faceHeight,
    head.tragionNasionDepth,
    "faceHeight and tragionNasionDepth",
  );
  triangle(
    "nasalBridgeLength",
    height,
    head.face?.nose?.protrusion,
    "face.nose.height and face.nose.protrusion",
  );
  triangle(
    "upperFacialHeight",
    height,
    head.upperLipHeight,
    "face.nose.height and upperLipHeight",
  );

  /** A missing side of a triangle is an unknown, never a zero-length edge. */
  function triangle(
    key: "nasalBridgeLength" | "upperFacialHeight" | "tragionSubnasaleDepth" | "tragionGnathionDepth",
    a: number | undefined,
    b: number | undefined,
    sources: string,
  ): void {
    const value: number | undefined = head[key];
    if (value === undefined || a === undefined || b === undefined) return;
    const lower: number = Math.abs(a - b);
    const upper: number = a + b;
    if (value < lower || value > upper)
      errors.push(humanParameterError(
        "constraint",
        `${path}.${key}`,
        `a distance in [${lower}, ${upper}] mm`,
        `The landmark distances must form a triangle with ${sources}.`,
        value,
      ));
  }
}
