import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { withReference } from "../authored-measures/withReference";
import { HAMMER_THROW_BANDS } from "./HAMMER_THROW_BANDS";
import { HAMMER_THROW_REFERENCE } from "./HAMMER_THROW_REFERENCE";
import { HAMMER_THROW_UNITS } from "./HAMMER_THROW_UNITS";
import { declareHammerThrow } from "./declareHammerThrow";

type Dimension = AutoMovieArchetypeHammerThrow.Dimension;

/** Declare a throwing hammer, the men's or the women's. */
export function createHammerThrowArchetype(
  params: AutoMovieArchetypeHammerThrow.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHammerThrow.Affordance,
  Dimension
> {
  return declareHammerThrow(
    withReference<Dimension>(
      takeStatedSizes<Dimension>({
        family: "hammerThrow",
        units: HAMMER_THROW_UNITS,
        seed,
        fixed: params,
        limits: authoredLimits<Dimension>(HAMMER_THROW_UNITS, {
          handleDiameter: "The grip has a thickness.",
          handleWidth: "Two hands lie on the grip.",
          wireDiameter: "The wire has a thickness.",
        }),
        choices: {
          kind: {
            value: params.kind,
            options: {
              men: { bands: HAMMER_THROW_BANDS.men },
              women: { bands: HAMMER_THROW_BANDS.women },
            },
          },
        },
      }),
      HAMMER_THROW_REFERENCE[params.kind],
    ),
    params,
  );
}
