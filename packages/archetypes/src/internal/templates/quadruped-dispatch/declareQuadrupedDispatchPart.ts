import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCamel } from "../../../templates/animals/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeCat } from "../../../templates/animals/AutoMovieArchetypeCat";
import { AutoMovieArchetypeDeer } from "../../../templates/animals/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeDog } from "../../../templates/animals/AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "../../../templates/animals/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeHorse } from "../../../templates/animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeMule } from "../../../templates/animals/AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "../../../templates/animals/AutoMovieArchetypeOx";
import { AutoMovieArchetypePony } from "../../../templates/animals/AutoMovieArchetypePony";
import type { AutoMovieArchetypeQuadruped } from "../../../templates/animals/AutoMovieArchetypeQuadruped";
import { QUADRUPED_KINDS } from "./QUADRUPED_KINDS";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";

/** A four-legged animal of the kind its author names, by that kind's own declaration. */
export function declareQuadrupedDispatchPart(
  params: AutoMovieArchetypeQuadruped.IPartParams,
): IAutoMoviePartAssembly {
  const { kind } = params;
  switch (params.kind) {
    case "horse":
      return AutoMovieArchetypeHorse.part(params);
    case "pony":
      return AutoMovieArchetypePony.part(params);
    case "donkey":
      return AutoMovieArchetypeDonkey.part(params);
    case "mule":
      return AutoMovieArchetypeMule.part(params);
    case "dog":
      return AutoMovieArchetypeDog.part(params);
    case "cat":
      return AutoMovieArchetypeCat.part(params);
    case "ox":
      return AutoMovieArchetypeOx.part(params);
    case "camel":
      return AutoMovieArchetypeCamel.part(params);
    case "deer":
      return AutoMovieArchetypeDeer.part(params);
  }
  // Keep the unknown choice on the draw so the reader reports it at its source.
  return AutoMovieArchetypePart.assemble({
    base: "origin",
    uses: {
      origin: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" },
        }),
        {
          draw: {
            family: "quadruped",
            units: {},
            choices: {
              kind: {
                value: kind,
                options: Object.fromEntries(QUADRUPED_KINDS.map((key) => [key, {}])),
              },
            },
          },
        },
      ),
    },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("origin", "base") },
  });
}
