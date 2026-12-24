import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeConsole } from "../../models/furniture/AutoMovieArchetypeConsole";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { CONSOLE_FITS } from "./CONSOLE_FITS";
import { CONSOLE_REFERENCE } from "./CONSOLE_REFERENCE";
import { CONSOLE_SIZES } from "./CONSOLE_SIZES";
import { CONSOLE_UNITS } from "./CONSOLE_UNITS";
import { declareConsole } from "./declareConsole";

/** A control console of a listed or an author's width. */
export function createConsoleArchetype(
  params: AutoMovieArchetypeConsole.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeConsole.Affordance,
  Dimension
> {
  return declareConsole(
    params,
    withReference<Dimension>(
      {
        family: "console",
        units: CONSOLE_UNITS,
        seed,
        fixed: params,
        limits: authoredLimits<Dimension>(CONSOLE_UNITS, {
          mass: "Weigh the console without the equipment on and in it.",
        }),
        constraints: CONSOLE_FITS,
        choices: {
          size: {
            value: params.size,
            options: {
              "48in": { figures: CONSOLE_SIZES["48in"] },
              "60in": { figures: CONSOLE_SIZES["60in"] },
              "72in": { figures: CONSOLE_SIZES["72in"] },
              specimen: {
                limits: authoredLimits<Dimension>(CONSOLE_UNITS, {
                  width: "Measure the console along its operator's edge.",
                }),
              },
            },
          },
        },
      },
      CONSOLE_REFERENCE,
    ),
  );
}

type Dimension = AutoMovieArchetypeConsole.Dimension;
