import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesEffectorTravel,
  IAutoMovieMotionHumanTipHat,
} from "@automovie/interface";

import { bindBySide } from "../layered-action/bindBySide";
import { TIP_HAT } from "./TIP_HAT";
import type { TipHatPhase } from "./TipHatPhase";

/**
 * Take the hat by its brim, lift it straight up a third of the head's radius
 * and wear it again where it sat (Emily Post, _Etiquette_, 1922, "Lifting the
 * Hat", https://www.gutenberg.org/ebooks/14314).
 */
export function tipHat(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTipHat>,
): ReturnType<typeof TIP_HAT> {
  const { prop, hand }: IAutoMovieMotionHumanTipHat = context.params;
  const brim: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: prop,
    site: "hold",
  };
  const worn: IAutoMovieMotionFrameTarget = { type: "worn", prop };
  const lifted: IAutoMovieMotionFrameTarget = {
    type: "between",
    a: worn,
    b: {
      type: "proportional",
      of: worn,
      axes: "world",
      y: { shares: { headRadius: 1 / 3 } },
    },
    share: 1,
    axes: "a",
  };
  const lift: IAutoMovieMotionHumanPhases.Length = {
    type: "transport",
    reach: { type: "frames", from: worn, to: lifted },
  };
  return TIP_HAT(
    context,
    bindBySide<TipHatPhase, "strokeEnd">(
      hand ?? { type: "dominant", limb: "hand" },
      (side: AutoMovieHumanSide) => {
        const reach: IAutoMovieMotionHumanPhasesEffectorTravel = {
          type: "effector",
          limb: side === "left" ? "leftArm" : "rightArm",
          side,
          target: brim,
          effector: { type: "hand", side, surface: "grip" },
        };
        return {
          timing: {
            phases: [
              {
                name: "approach",
                length: {
                  type: "aimed",
                  reach,
                  target: { type: "grip", target: brim, side },
                },
                event: false,
              },
              { name: "strokeStart", length: lift },
              { name: "stroke", length: lift },
              { name: "relax", length: { type: "transport", reach } },
            ],
            names: { relax: "strokeEnd" },
          },
          operands: [
            {
              type: "gripOn",
              props: {
                target: brim,
                side,
                time: "strokeStart",
                stages: [
                  {
                    type: "goal",
                    goal: {
                      effector: { type: "held", prop },
                      target: lifted,
                      track: "frozen",
                    },
                    start: "stroke",
                  },
                ],
                release: "relax",
                back: "end",
                place: {
                  target: {
                    type: "wear",
                    on: { type: "link", link: "head" },
                    seat: worn,
                  },
                },
              },
            },
          ],
        };
      },
    ),
  );
}
