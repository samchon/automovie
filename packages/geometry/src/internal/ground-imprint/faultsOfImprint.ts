import type { IAutoMovieConstraintError } from "@automovie/interface";

import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";

/** Numbers of a material with which no ground can be pressed. */
export function faultsOfImprint(
  material: AutoMovieGeometryGroundImprint.IMaterial,
): IAutoMovieConstraintError[] {
  const { compliance, depth, compression, repose, spacing, deviation } = material;
  const rules: readonly [
    name: keyof AutoMovieGeometryGroundImprint.IMaterial,
    holds: boolean,
    expected: string,
  ][] = [
    ["compliance", compliance >= 0, "A compliance of at least 0."],
    ["depth", depth >= 0, "A depth of at least 0."],
    [
      "compression",
      compression >= 0 && compression <= 1,
      "A share from 0 to 1.",
    ],
    [
      "repose",
      repose > 0 && repose <= 90,
      "An angle above 0 and at most 90 degrees.",
    ],
    ["spacing", spacing > 0, "A distance above 0."],
    ["deviation", deviation > 0, "A height above 0."],
  ];
  return rules
    .filter(([, holds]): boolean => !holds)
    .map(
      ([name, , expected]): IAutoMovieConstraintError => ({
        domain: "constraint",
        kind: "range",
        severity: "error",
        path: `$input.material.${name}`,
        value: material[name],
        expected,
        reason: "No ground has this number.",
        fix: `State another ${name}.`,
      }),
    );
}
