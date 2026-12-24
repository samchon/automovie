import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { BOOM_STAND_LIMITS } from "../microphone/BOOM_STAND_LIMITS";
import { DESK_STAND_LIMITS } from "../microphone/DESK_STAND_LIMITS";
import { HANDHELD_LIMITS } from "../microphone/HANDHELD_LIMITS";
import { LAVALIER_LIMITS } from "../microphone/LAVALIER_LIMITS";
import { STRAIGHT_STAND_LIMITS } from "../microphone/STRAIGHT_STAND_LIMITS";
import { declareDeskStandMicrophone } from "../microphone/declareDeskStandMicrophone";
import { declareLavalierMicrophone } from "../microphone/declareLavalierMicrophone";
import { MICROPHONE_BANDS } from "./MICROPHONE_BANDS";
import { MICROPHONE_UNITS } from "./MICROPHONE_UNITS";
import { declareHandheldMicrophone } from "./declareHandheldMicrophone";
import { declareMicrophoneStand } from "./declareMicrophoneStand";

/** What each stand has: a boom at its top, and legs in place of a round base. */
const STANDS = {
  boomStand: { boom: true, legs: true },
  straightStand: { boom: false, legs: false },
} as const;

/**
 * A microphone: a handheld vocal microphone, a boom stand or a straight stand
 * that holds one, a clip-on lavalier or a tabletop desk stand microphone.
 */
export function createMicrophoneArchetype(
  params: AutoMovieArchetypeMicrophone.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrophone.Affordance,
  AutoMovieArchetypeMicrophone.Dimension
> {
  const { size, ...stated } = params;
  const { cable: _cable, ...fixed } = { cable: undefined, ...stated };
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeMicrophone.Dimension> = {
    family: "microphone",
    units: MICROPHONE_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: params.kind,
        options: {
          handheld: {
            choices: {
              size: specimenChoice<AutoMovieArchetypeMicrophone.Dimension>(
                size,
                MICROPHONE_BANDS.handheld,
                MICROPHONE_UNITS,
                HANDHELD_LIMITS,
              ),
            },
          },
          boomStand: {
            limits: BOOM_STAND_LIMITS,
            choices: {
              size: specimenChoice<AutoMovieArchetypeMicrophone.Dimension>(
                size,
                MICROPHONE_BANDS.boomStand,
                MICROPHONE_UNITS,
              ),
            },
          },
          straightStand: {
            limits: STRAIGHT_STAND_LIMITS,
            choices: {
              size: specimenChoice<AutoMovieArchetypeMicrophone.Dimension>(
                size,
                MICROPHONE_BANDS.straightStand,
                MICROPHONE_UNITS,
              ),
            },
          },
          lavalier: { limits: LAVALIER_LIMITS },
          deskStand: { limits: DESK_STAND_LIMITS },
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
  return declareMicrophoneStand(params, draw, STANDS[params.kind]);
}
