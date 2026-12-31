import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { partPort } from "../part-templates/partPort";

/** Retain an unregistered selection on the draw without attaching a substitute body. */
export function unregisteredAnimalPart(
  family: string,
  axis: "kind" | "cohort",
  value: string,
  choices: readonly string[],
): IAutoMoviePartAssembly {
  return AutoMovieArchetypePart.assemble({
    base: "origin",
    uses: {
      origin: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: partPort([0, 0, 0], "base") }), {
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
    ports: { base: AutoMovieArchetypePart.ref("origin", "base") },
  });
}
