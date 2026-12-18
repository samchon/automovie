import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDisarm,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { performLayered } from "../layered-action/performLayered";

type Instant = "waiting" | "gripped" | "released" | "start" | "end";

/** Turn the armed forearm with the defender's lever and open the hand. */
export function playYieldWeapon(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDisarm.IYield>,
): ReturnType<typeof performLayered> {
  const { of, prop }: IAutoMovieMotionHumanDisarm.IYield = context.params;
  const side: AutoMovieHumanSide = context.params.armed ?? "right";
  return performLayered<Instant>(context, {
    family: "yieldWeapon",
    decisive: "released",
    interrupts: {},
    timing: {
      phases: [
        {
          name: "waiting",
          length: { type: "until", against: of, event: "gripped" },
          still: true,
          event: false,
        },
        {
          name: "gripped",
          length: { type: "until", against: of, event: "taken" },
        },
        { name: "released", length: 0.4 },
      ],
    },
    limbs: [
      AutoMovieMotionHumanCustody.prepareCarry<Instant>({
        prop,
        sides: [side],
        start: "start",
        end: "released",
      }),
    ],
    effects: [
      // The forearm's twist is authored, from no study.
      AutoMovieMotionHumanPose.add<Instant>({
        start: "gripped",
        end: "end",
        angles:
          side === "left"
            ? { leftLowerArm: [0, 0, 70] }
            : { rightLowerArm: [0, 0, -70] },
      }),
      AutoMovieMotionHumanHand.shape<Instant>({
        side,
        shape: "relaxed",
        start: "released",
        end: "end",
      }),
    ],
  });
}
