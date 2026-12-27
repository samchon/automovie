import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { HAMMER_THROW_BANDS } from "./HAMMER_THROW_BANDS";
import { HAMMER_THROW_REFERENCE } from "./HAMMER_THROW_REFERENCE";
import { HAMMER_THROW_SHAPE } from "./HAMMER_THROW_SHAPE";
import { HAMMER_THROW_UNITS } from "./HAMMER_THROW_UNITS";
import { declareHammerThrow } from "./declareHammerThrow";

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
      {
        family: "hammerThrow",
        units: HAMMER_THROW_UNITS,
        seed,
        fixed: params,
        bands: params.kind === undefined ? {} : HAMMER_THROW_BANDS[params.kind],
        limits: authoredLimits<Dimension>(HAMMER_THROW_UNITS, {
          diameter: "The head is a ball.",
          length: "The wire reaches from the grip to the head.",
          mass: "Weigh the hammer.",
          handleDiameter: "The grip has a thickness.",
          handleWidth: "Two hands lie on the grip.",
          wireDiameter: "The wire has a thickness.",
        }),
      },
      params.kind === undefined
        ? HAMMER_THROW_SHAPE
        : HAMMER_THROW_REFERENCE[params.kind],
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeHammerThrow.Dimension;
