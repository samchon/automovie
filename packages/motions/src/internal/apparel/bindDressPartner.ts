import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDressPartner,
  IAutoMovieMotionHumanPhasesEffectorTravel,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { bindBySide } from "../layered-action/bindBySide";
import { declareHeldTravel } from "../wardrobe/declareHeldTravel";
import { DRESS_PARTNER } from "./DRESS_PARTNER";
import type { DressPartnerPhase } from "./DressPartnerPhase";

/**
 * State the partner's region, the item laid there and any tie it keeps.
 *
 * An item without a socket has no insertion axis, so only its contact point is
 * held and the arm takes its own attitude.
 */
export function bindDressPartner(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDressPartner>,
  family: "dressPartner" | "bindPartner",
  bond?: IAutoMovieMotionHumanCustody.IBond,
): ReturnType<typeof DRESS_PARTNER> {
  const {
    prop,
    partner,
    region: site,
    point,
    hold = "beat",
    side,
  }: IAutoMovieMotionHumanDressPartner = context.params;
  const region: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: partner,
    site,
  };
  return DRESS_PARTNER(
    context,
    bindBySide<DressPartnerPhase>(side ?? {
      type: "holder",
      prop,
      otherwise: { type: "dominant", limb: "hand" },
    }, (acting: AutoMovieHumanSide) => {
      const reach: IAutoMovieMotionHumanPhasesEffectorTravel = declareHeldTravel(
        acting,
        prop,
        region,
        point,
      );
      return {
        family,
        timing: {
          phases: [
            {
              name: "approach",
              length: { type: "aimed", reach, target: 0 },
              event: false,
            },
            { name: "stroke", length: AutoMovieMotionHumanPhases.pause(hold) },
            { name: "relax", length: { type: "transport", reach } },
          ],
        },
        operands: [
          {
            type: "custodyPlace",
            props: {
              prop,
              side: acting,
              target: { type: "wear", on: region },
              ...(point === undefined
                ? { freedom: "preferred", setback: 0 }
                : { via: point }),
              ...(bond === undefined ? {} : { bond }),
              start: "start",
              time: "stroke",
              end: "end",
            },
          },
        ],
      };
    }),
  );
}
