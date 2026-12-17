import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClinch,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { AutoMovieMotionHumanBalance } from "../../primitives/human/authoring/balance/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanForce } from "../../primitives/human/authoring/balance/AutoMovieMotionHumanForce";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { actWithHand } from "../guard-pose/actWithHand";
import { timeWithHand } from "../guard-pose/timeWithHand";
import { performLayered } from "../layered-action/performLayered";
import { clinchPlaces } from "./clinchPlaces";

type Instant = "approach" | "ready" | "relax" | "start" | "end";

/** Take a partner with both hands, hold them and let go. */
export function playClinch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClinch.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanClinch.IParams = context.params;
  const grip: IAutoMovieMotionHumanClinch.Grip = p.grip ?? "plum";
  // Both arms share the rule, so the collar hand and the other one never meet.
  const collar: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule =
    p.hand ?? { type: "dominant", limb: "hand" };
  // Both hands close and come home together, as the farther one arrives.
  const travel: IAutoMovieMotionHumanPhases.Length = timeWithHand(
    collar,
    (by) => ({ type: "longest", of: [aimed("left", by), aimed("right", by)] }),
  );

  function site(
    side: AutoMovieHumanSide,
    by: AutoMovieHumanSide,
  ): IAutoMovieMotionFrameTargetSite {
    return {
      type: "site",
      entity: p.partner,
      site: clinchPlaces(grip, by)[side].region,
    };
  }
  function aimed(
    side: AutoMovieHumanSide,
    by: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPhases.Length {
    const target: IAutoMovieMotionFrameTargetSite = site(side, by);
    return {
      type: "aimed",
      reach: AutoMovieMotionHumanReach.travel({
        limb: `${side}Arm`,
        side,
        target,
      }),
      target: { type: "grip", target, side },
    };
  }
  function hold(side: AutoMovieHumanSide): IAutoMovieMotionHumanOperand<Instant> {
    return actWithHand<Instant>(collar, (by) => {
      const across: number = clinchPlaces(grip, by)[side].across;
      return AutoMovieMotionHumanGrip.on<Instant>({
        side,
        target: site(side, by),
        ...(across === 0
          ? {}
          : {
              offset: {
                type: "shift",
                left: {
                  person: p.partner,
                  shares: { shoulderHalfWidth: across },
                },
              },
            }),
        time: "ready",
        release: "relax",
        back: "end",
      });
    });
  }

  return performLayered<Instant>(context, {
    family: "clinch",
    decisive: "ready",
    interrupts: {
      knee: [
        {
          window: { start: "ready", end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: 0.15,
        },
      ],
      any: [
        { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    timing: {
      phases: [
        { name: "approach", length: travel, event: false },
        {
          name: "ready",
          length: p.hold ?? { type: "default", key: "clinch.hold" },
          still: true,
        },
        { name: "relax", length: travel },
      ],
      ...(p.manner === undefined ? {} : { manner: p.manner }),
    },
    body:
      p.under === undefined
        ? []
        : [
            AutoMovieMotionHumanForce.enter<Instant>({
              partner: p.partner,
              ...p.under,
              start: "start",
              end: "ready",
            }),
          ],
    limbs: [hold("left"), hold("right")],
    effects:
      p.balance === undefined
        ? []
        : [
            AutoMovieMotionHumanBalance.keep<Instant>({
              ...(p.balance.by === undefined ? {} : { by: p.balance.by }),
              start: "start",
              end: "end",
            }),
          ],
  });
}
