import type { IAutoMovieModelDeclaration, IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { BOOM_STAND_LIMITS } from "../microphone/BOOM_STAND_LIMITS";
import { DESK_STAND_LIMITS } from "../microphone/DESK_STAND_LIMITS";
import { LAVALIER_LIMITS } from "../microphone/LAVALIER_LIMITS";
import { declareDeskStandMicrophone } from "../microphone/declareDeskStandMicrophone";
import { declareLavalierMicrophone } from "../microphone/declareLavalierMicrophone";
import { MICROPHONE_BANDS } from "./MICROPHONE_BANDS";
import { MICROPHONE_UNITS } from "./MICROPHONE_UNITS";
import { declareHandheldMicrophone } from "./declareHandheldMicrophone";
import { declareMicrophoneStand } from "./declareMicrophoneStand";

/**
 * A microphone: a handheld vocal microphone, a tripod boom stand that holds
 * one, a clip-on lavalier or a tabletop desk stand microphone.
 */
export function createMicrophoneArchetype(
  params: AutoMovieArchetypeMicrophone.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrophone.Affordance,
  AutoMovieArchetypeMicrophone.Dimension
> {
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeMicrophone.Dimension> = {
    family: "microphone",
    units: MICROPHONE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          handheld: { bands: MICROPHONE_BANDS.handheld },
          boomStand: {
            bands: MICROPHONE_BANDS.boomStand,
            limits: BOOM_STAND_LIMITS,
          },
          lavalier: {
            bands: MICROPHONE_BANDS.lavalier,
            limits: LAVALIER_LIMITS,
          },
          deskStand: {
            bands: MICROPHONE_BANDS.deskStand,
            limits: DESK_STAND_LIMITS,
          },
        },
      },
    },
  };
  if (params.kind === "handheld")
    return declareHandheldMicrophone(params, draw);
  if (params.kind === "lavalier")
    return declareLavalierMicrophone(params, draw);
  if (params.kind === "deskStand")
    return declareDeskStandMicrophone(params, draw);
  const stand = declareMicrophoneStand(params, draw);
  return {
    ...stand,
    sites: [
      ...(stand.sites ?? []),
      {
        id: "shaftGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "lower-tube",
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "power",
        aperture: params.lower,
        length: {
          operator: "-",
          left: {
            operator: "-",
            left: { dimension: "minHeight" },
            right: params.overlap,
          },
          right: params.hub,
        },
      },
    ],
  };
}
