import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHostageHold,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { actWithHand } from "../guard-pose/actWithHand";
import { timeWithHand } from "../guard-pose/timeWithHand";
import { performLayered } from "../layered-action/performLayered";

type Instant = "reach" | "held" | "loosed" | "start" | "end";

/** Hold a hostage from behind, present a weapon and walk backward with them. */
export function playHostageHold(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHostageHold.IParams>,
): ReturnType<typeof performLayered> {
  const {
    partner,
    arm,
    weapon,
    back = 0,
    speed,
    duration,
  }: IAutoMovieMotionHumanHostageHold.IParams = context.params;
  const armed: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule =
    weapon?.hand ?? { type: "dominant", limb: "hand" };

  /** Keep a goal on the hostage from the hold's closing to its opening. */
  function keep(
    side: AutoMovieHumanSide,
    goal: IAutoMovieMotionHumanEffectorGoal,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return AutoMovieMotionHumanReach.arm<Instant>({
      side,
      stages: [
        {
          type: "goal",
          goal: { ...goal, track: "live" },
          start: "held",
          end: "loosed",
        },
      ],
      back: "end",
    });
  }

  return performLayered<Instant>(context, {
    family: "hostageHold",
    decisive: "held",
    interrupts: {
      any: [
        { window: { start: "loosed", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    timing: {
      phases: [
        {
          name: "reach",
          length: timeWithHand(armed, (side) => ({
            type: "transport",
            reach: AutoMovieMotionHumanReach.travel({
              limb: `${otherSide(side)}Arm`,
              side: otherSide(side),
              target: { type: "site", entity: partner, site: "sternum" },
            }),
          })),
          event: false,
        },
        { name: "held", length: duration ?? 3, still: true, fixed: true },
        { name: "loosed", length: 0.5 },
      ],
    },
    body:
      back === 0
        ? []
        : [
            AutoMovieMotionHumanStep.locomote<Instant>({
              mode: "backpedal",
              straight: { azimuth: 180, distance: back },
              ...(speed === undefined ? {} : { speed }),
              start: "held",
              end: "loosed",
            }),
          ],
    limbs: [
      // A quarter turn on the region lays the forearm across the hostage.
      actWithHand<Instant>(armed, (side) =>
        keep(otherSide(side), {
          effector: { type: "hand", side: otherSide(side), surface: "palm" },
          target: {
            type: "site",
            entity: partner,
            site: arm === "neck" ? "throat" : "sternum",
          },
          offset: {
            position: { x: 0, y: 0, z: 0 },
            rotation: {
              x: 0,
              y: side === "left" ? -Math.SQRT1_2 : Math.SQRT1_2,
              z: 0,
              w: Math.SQRT1_2,
            },
          },
        })),
      ...(weapon === undefined
        ? []
        : [
            actWithHand<Instant>(armed, (side) =>
              keep(side, {
                effector: {
                  type: "held",
                  prop: weapon.prop,
                  site: weapon.point,
                },
                target: {
                  type: "site",
                  entity: partner,
                  site: weapon.region ?? "templeRight",
                },
              })),
          ]),
    ],
    effects:
      weapon === undefined
        ? []
        : [
            actWithHand<Instant>(armed, (side) =>
              AutoMovieMotionHumanCustody.prepareCarry<Instant>({
                prop: weapon.prop,
                sides: [side],
                start: "start",
                end: "end",
              })),
          ],
  });
}

/** The other side of the body. */
function otherSide(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}
