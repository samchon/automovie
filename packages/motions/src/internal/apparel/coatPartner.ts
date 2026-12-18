import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCoatPartner,
  IAutoMovieMotionHumanPartCustodyPlace,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { COAT_PARTNER_SETTLE } from "../wardrobe/COAT_PARTNER_SETTLE";
import { declareHeldTravel } from "../wardrobe/declareHeldTravel";
import { declareWardrobeCollar } from "../wardrobe/declareWardrobeCollar";
import { COAT_PARTNER } from "./COAT_PARTNER";
import type { CoatPartnerPhase } from "./CoatPartnerPhase";

/** Bring the jacket's wear socket to the partner's collar and hold it open. */
export function coatPartner(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoatPartner>,
): ReturnType<typeof COAT_PARTNER> {
  const { prop, partner, hand, hold }: IAutoMovieMotionHumanCoatPartner =
    context.params;
  const collar: IAutoMovieMotionFrameTarget = declareWardrobeCollar(partner);
  const by: IAutoMovieMotionHumanSideRule = { type: "holder", prop };
  function carry(side: AutoMovieHumanSide): IAutoMovieMotionHumanPhases.Length {
    return {
      type: "transport",
      reach: declareHeldTravel(side, prop, collar, "wear"),
    };
  }
  function place(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPartCustodyPlace<CoatPartnerPhase | "start" | "end"> {
    return {
      type: "custodyPlace",
      props: {
        prop,
        side,
        target: {
          type: "wear",
          on: { type: "link", entity: partner, link: "chest" },
          seat: collar,
        },
        via: "wear",
        setback: 0,
        recourse: [],
        keep: { subjects: [{ type: "performer", subject: partner }] },
        start: "start",
        time: "collarReady",
        holdEnd: "jacketWorn",
        end: "end",
      },
    };
  }
  const travel: IAutoMovieMotionHumanPhases.Length =
    hand === undefined
      ? { type: "sided", by, left: carry("left"), right: carry("right") }
      : carry(hand);
  return COAT_PARTNER(context, {
    timing: {
      phases: [
        { name: "approach", length: travel, event: false },
        { name: "collarReady", length: hold, fixed: true },
        {
          name: "settle",
          length: COAT_PARTNER_SETTLE,
          fixed: true,
          event: false,
        },
        { name: "jacketWorn", length: travel },
      ],
      names: { end: "relax" },
    },
    operands: [
      hand === undefined
        ? { type: "sided", by, left: place("left"), right: place("right") }
        : place(hand),
    ],
  });
}
