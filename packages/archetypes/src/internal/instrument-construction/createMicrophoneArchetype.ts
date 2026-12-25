import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { DESK_STAND_LIMITS } from "../microphone/DESK_STAND_LIMITS";
import { HANDHELD_LIMITS } from "../microphone/HANDHELD_LIMITS";
import { LAVALIER_LIMITS } from "../microphone/LAVALIER_LIMITS";
import { MICROPHONE_STANDS } from "../microphone/MICROPHONE_STANDS";
import { declareDeskStandMicrophone } from "../microphone/declareDeskStandMicrophone";
import { declareLavalierMicrophone } from "../microphone/declareLavalierMicrophone";
import { microphoneStandOption } from "../microphone/microphoneStandOption";
import { MICROPHONE_BANDS } from "./MICROPHONE_BANDS";
import { MICROPHONE_UNITS } from "./MICROPHONE_UNITS";
import { declareHandheldMicrophone } from "./declareHandheldMicrophone";
import { declareMicrophoneStand } from "./declareMicrophoneStand";

/** The form that a stand's author states, over its maker's. */
const formOf = (
  params: Extract<
    AutoMovieArchetypeMicrophone.IParams,
    { kind: AutoMovieArchetypeMicrophone.StandKind }
  >,
): AutoMovieArchetypeMicrophone.IStandForm => {
  const { top, foot } = MICROPHONE_STANDS[params.kind];
  return { top: params.top ?? top, foot: params.foot ?? foot };
};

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
          boomStand: microphoneStandOption(
            "boomStand",
            params.kind === "boomStand" ? formOf(params) : undefined,
            size,
          ),
          straightStand: microphoneStandOption(
            "straightStand",
            params.kind === "straightStand" ? formOf(params) : undefined,
            size,
          ),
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
  return declareMicrophoneStand(params, draw, formOf(params));
}
