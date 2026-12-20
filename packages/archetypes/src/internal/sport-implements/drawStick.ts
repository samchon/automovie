import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { STICK_BUILD_BANDS } from "./STICK_BUILD_BANDS";
import { STICK_BUILD_UNITS } from "./STICK_BUILD_UNITS";

/**
 * The dimensions of a sport stick. Every kind is offered, so a dimension only
 * another kind has is refused.
 */
export function drawStick<Kind extends AutoMovieArchetypeStick.Kind>(
  kind: Kind,
  params: Readonly<
    Partial<Record<AutoMovieArchetypeStick.Dimension, number>>
  >,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeStick.Dimension, { kind: Kind }> {
  return {
    family: "stick",
    units: STICK_BUILD_UNITS,
    seed,
    limits: {
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
    },
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: Object.fromEntries(
          Object.entries(STICK_BUILD_BANDS).map(
            ([name, bands]): [
              string,
              IAutoMovieModelOption<AutoMovieArchetypeStick.Dimension>,
            ] => [name, { bands }],
          ),
        ) as Readonly<
          Record<
            Kind,
            IAutoMovieModelOption<AutoMovieArchetypeStick.Dimension>
          >
        >,
      },
    },
  };
}
