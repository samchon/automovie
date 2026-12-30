import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDart } from "../../models/sport/equipment/AutoMovieArchetypeDart";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { DART_BUILD } from "./DART_BUILD";
import { DART_REFERENCE } from "./DART_REFERENCE";
import { DART_UNITS } from "./DART_UNITS";
import { declareDart } from "./declareDart";

/** Declare a dart. */
export function createDartArchetype(
  params: AutoMovieArchetypeDart.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDart.Affordance, Dimension> {
  const build = { ...DART_BUILD, ...params.build };
  return declareDart(
    withReference<Dimension>(
      {
        family: "dart",
        units: DART_UNITS,
        seed,
        fixed: params,
        constraints: [
          {
            terms: {
              length: 1,
              pointLength: -1,
              barrelLength: -1,
              flightWidth: scaled<never>(-1, build.flight.long),
            },
            minimum: 0,
            reason: "The flight ends behind the barrel, where the hand holds it.",
          },
        ],
      },
      DART_REFERENCE,
    ),
    params,
    build,
  );
}

type Dimension = AutoMovieArchetypeDart.Dimension;
