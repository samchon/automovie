import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDisarm,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { actWithHand } from "../guard-pose/actWithHand";
import { timeWithHand } from "../guard-pose/timeWithHand";
import { performLayered } from "../layered-action/performLayered";

type Instant = "approach" | "gripped" | "taken" | "start" | "end";

/** Take a weapon from a partner's hand. */
export function playDisarm(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDisarm.IParams>,
): ReturnType<typeof performLayered> {
  const { partner, prop, kind, armed, hand, lever }: IAutoMovieMotionHumanDisarm.IParams =
    context.params;
  const taking: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule =
    hand ?? { type: "dominant", limb: "hand" };
  const wrist: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: partner,
    site: armed === "left" ? "wristLeft" : "wristRight",
  };
  // Where the other hand levers the armed one round.
  const purchase: IAutoMovieMotionFrameTargetSite =
    kind === "handgun"
      ? { type: "site", entity: prop, site: "slide" }
      : {
          type: "site",
          entity: partner,
          site: armed === "left" ? "forearmLeft" : "forearmRight",
        };
  return performLayered<Instant>(context, {
    family: "disarm",
    decisive: "taken",
    interrupts: {
      any: [
        { window: { start: "taken", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    timing: {
      phases: [
        {
          name: "approach",
          length: timeWithHand(taking, (side) => ({
            type: "transport",
            reach: AutoMovieMotionHumanReach.travel({
              limb: `${side}Arm`,
              side,
              target: wrist,
            }),
          })),
          event: false,
        },
        { name: "gripped", length: lever ?? 0.5, fixed: true },
        { name: "taken", length: 0.4 },
      ],
    },
    limbs: [
      actWithHand<Instant>(taking, (side) =>
        AutoMovieMotionHumanGrip.on<Instant>({
          side,
          target: wrist,
          time: "gripped",
          release: "taken",
        })),
      actWithHand<Instant>(taking, (side) =>
        AutoMovieMotionHumanGrip.on<Instant>({
          side: side === "left" ? "right" : "left",
          target: purchase,
          time: "gripped",
          release: "taken",
          back: "end",
        })),
    ],
    effects: [
      actWithHand<Instant>(taking, (side) =>
        AutoMovieMotionHumanCustody.transfer<Instant>({
          prop,
          to: { type: "hand", side },
          time: "taken",
        })),
    ],
  });
}
