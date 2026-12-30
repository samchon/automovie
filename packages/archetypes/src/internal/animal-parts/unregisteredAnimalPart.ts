import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { partPort } from "../part-templates/partPort";

/** Retain an unregistered selection on the draw without attaching a substitute body. */
export function unregisteredAnimalPart(
  family: string,
  axis: "kind" | "cohort",
  value: string,
  choices: readonly string[],
): IAutoMoviePartAssembly {
  return A.assemble({
    base: "origin",
    uses: {
      origin: A.use(A.frame({ base: partPort([0, 0, 0], "base") }), {
        draw: {
          family, units: {},
          choices: { [axis]: {
            value,
            options: Object.fromEntries(choices.map((key) => [key, {}])),
          } },
        },
      }),
    },
    joins: {},
    ports: { base: A.ref("origin", "base") },
  });
}
