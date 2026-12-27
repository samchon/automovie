import type { IAutoMovieCompilerFinding } from "@automovie/interface";

import { finding } from "../../diagnostics/finding";

/** Tell that a path names no installed opening, with the paths that do. */
export function tellOpenings(
  path: readonly string[],
  openings: readonly (readonly string[])[],
): IAutoMovieCompilerFinding<"reference"> {
  return {
    ...finding(
      "reference",
      ["path"],
      [],
      path.join("/"),
      "The path of an opening that the space installs",
      openings.length === 0
        ? "The space installs no opening."
        : `The space installs no opening "${path.join("/")}".`,
      "Name the spaces around the opening and then its own path.",
    ),
    feasible: {
      kind: "alternatives",
      values: openings.map((one) => one.join("/")),
    },
  };
}
