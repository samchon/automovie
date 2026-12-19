import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageBladeCarrier } from "../../models/weapons/AutoMovieArchetypeStageBladeCarrier";
import { HOLSTER_BANDS } from "../wearable-geometry/HOLSTER_BANDS";
import { HOLSTER_BLADES } from "../wearable-geometry/HOLSTER_BLADES";
import { HOLSTER_OPTIONS } from "../wearable-geometry/HOLSTER_OPTIONS";
import { declareBladeCarrier } from "./declareBladeCarrier";

/** Draw and compile a scabbard or a sheath made to one blade. */
export function createStageBladeCarrierArchetype(
  params: AutoMovieArchetypeStageBladeCarrier.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageBladeCarrier.Affordance,
  AutoMovieArchetypeStageBladeCarrier.Dimension
> {
  const { scabbard, sheath } = HOLSTER_BLADES;
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeStageBladeCarrier.Dimension>(
      {
        family: "holster",
        units: { length: "m", width: "m", thickness: "m", mass: "kg" },
        seed,
        fixed: params,
        choices: {
          // First, so the chosen blade's bands replace the kind's own.
          carrier: { value: params.kind, options: HOLSTER_OPTIONS },
          kind: {
            value: params.kind,
            options: {
              scabbard: {
                bands: HOLSTER_BANDS.scabbard,
                choices: {
                  blade: {
                    value: params.blade,
                    options: {
                      crecy: { bands: scabbard.crecy },
                      regent: { bands: scabbard.regent },
                      knight: { bands: scabbard.knight },
                      poitiers: { bands: scabbard.poitiers },
                      sabre: { bands: scabbard.sabre },
                      katana: { bands: scabbard.katana },
                      rapier: { bands: scabbard.rapier },
                    },
                  },
                },
              },
              sheath: {
                bands: HOLSTER_BANDS.sheath,
                choices: {
                  blade: {
                    value: params.blade,
                    options: {
                      dagger: { bands: sheath.dagger },
                      knife: { bands: sheath.knife },
                    },
                  },
                },
              },
            },
          },
        },
      },
    );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBladeCarrier(dimensions.value, params.kind, params.id),
  );
}
