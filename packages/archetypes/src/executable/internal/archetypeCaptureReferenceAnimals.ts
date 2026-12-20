import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import type { ArchetypeCaptureSubjectFactory } from "./capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";

/**
 * The ox, the camel and the deer, bare and with their equipment.
 *
 * @returns The bare and the equipped panel by their subject names.
 */
export function archetypeCaptureReferenceAnimals(): Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> {
  // Explicit review equipment, shared with the physical placement cases.
  const hook = { radius: 0.01, opening: 0.06, depth: 0.08 };
  const lead = { width: 0.02, thickness: 0.003, leadLength: 0.6, leadRadius: 0.004 };
  const pack = { length: 0.5, width: 0.3, thickness: 0.06, railRadius: 0.02, clearance: 0.005, hook };
  const yoke = { width: 0.8, radius: 0.04, neckAt: 0.3, clearance: 0.01, hook };
  return {
    "reference-quadrupeds": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        ox: AutoMovieArchetypeOx.create({ location: { file: "src/executable/internal/archetypeCaptureReferenceAnimals.ts", line: 25, column: 13 },  ...AutoMovieArchetypeOx.REFERENCE }, 73),
        camel: AutoMovieArchetypeCamel.create({ location: { file: "src/executable/internal/archetypeCaptureReferenceAnimals.ts", line: 26, column: 16 },  ...AutoMovieArchetypeCamel.REFERENCE }, 73),
        deer: AutoMovieArchetypeDeer.create({ location: { file: "src/executable/internal/archetypeCaptureReferenceAnimals.ts", line: 27, column: 15 },  ...AutoMovieArchetypeDeer.REFERENCE }, 73),
      }),
    "equipped-quadrupeds": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        "yoked-packed-led-ox": AutoMovieArchetypeOx.create({ location: { file: "src/executable/internal/archetypeCaptureReferenceAnimals.ts", line: 31, column: 32 },
          ...AutoMovieArchetypeOx.REFERENCE, lead, equipment: { yoke, pack },
        }, 73),
        "packed-led-camel": AutoMovieArchetypeCamel.create({ location: { file: "src/executable/internal/archetypeCaptureReferenceAnimals.ts", line: 34, column: 29 },
          ...AutoMovieArchetypeCamel.REFERENCE, lead, equipment: { pack },
        }, 73),
        "led-deer": AutoMovieArchetypeDeer.create({ location: { file: "src/executable/internal/archetypeCaptureReferenceAnimals.ts", line: 37, column: 21 },
          ...AutoMovieArchetypeDeer.REFERENCE, mass: 60.4, lead,
        }, 73),
      }),
  };
}
