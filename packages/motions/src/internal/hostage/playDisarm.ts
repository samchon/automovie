import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDisarm,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { bySide } from "../layered-action/bySide";
import type { LayeredBySide } from "../layered-action/LayeredBySide";
import { performSided } from "../layered-action/performSided";

type Instant = "approach" | "gripped" | "taken" | "start" | "end";

/** Take a weapon from a partner's hand. */
export function playDisarm(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDisarm.IParams>,
): ReturnType<typeof performSided> {
  const { partner, prop, kind, armed, hand, lever }: IAutoMovieMotionHumanDisarm.IParams =
    context.params;
  return performSided<Instant>(
    context,
    armed ?? { type: "holder", prop, of: partner },
    (held: AutoMovieHumanSide) => {
      const wrist: IAutoMovieMotionFrameTargetSite = {
        type: "site",
        entity: partner,
        site: held === "left" ? "wristLeft" : "wristRight",
      };
      // Where the other hand levers the armed one round.
      const purchase: IAutoMovieMotionFrameTargetSite =
        kind === "handgun"
          ? { type: "site", entity: prop, site: "slide" }
          : {
              type: "site",
              entity: partner,
              site: held === "left" ? "forearmLeft" : "forearmRight",
            };
      return bySide<LayeredBySide<Instant>>(
        hand ?? { type: "dominant", limb: "hand" },
        (side: AutoMovieHumanSide) => ({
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
                length: {
                  type: "transport",
                  reach: AutoMovieMotionHumanReach.travel({
                    limb: `${side}Arm`,
                    side,
                    target: wrist,
                  }),
                },
                event: false,
              },
              { name: "gripped", length: lever ?? 0.5, fixed: true },
              { name: "taken", length: 0.4 },
            ],
          },
          limbs: [
            AutoMovieMotionHumanGrip.on<Instant>({
              side,
              target: wrist,
              time: "gripped",
              release: "taken",
            }),
            AutoMovieMotionHumanGrip.on<Instant>({
              side: side === "left" ? "right" : "left",
              target: purchase,
              time: "gripped",
              release: "taken",
              back: "end",
            }),
          ],
          effects: [
            AutoMovieMotionHumanCustody.transfer<Instant>({
              prop,
              to: { type: "hand", side },
              time: "taken",
            }),
          ],
        }),
      );
    },
  );
}
