import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { AutoMovieMotionHumanWeapon } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { fightPlaces } from "./fightPlaces";

/**
 * The movements of one named defence, made with the side the blow comes to.
 *
 * @param kind The defence.
 * @param against The blow it answers.
 * @param region The defender's own region under attack, which a parry keeps its hand
 *   before.
 * @returns The movements on the clock of a defence: `read`, `set`, `release`.
 */
export function fightDefence(
  kind: IAutoMovieMotionHumanDefend.Kind,
  against: IAutoMovieMotionPerformance.IActionKey,
  region: AutoMovieHumanoidRegion,
): Response {
  const by: IAutoMovieMotionHumanSideRule = { type: "incoming", against };
  const sided = (
    declare: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand,
  ): IAutoMovieMotionHumanOperand =>
    AutoMovieMotionHumanReach.side(by, declare("left"), declare("right"));
  const arm = (
    place: (
      side: AutoMovieHumanSide,
    ) => readonly [IAutoMovieMotionHumanEffector, IAutoMovieMotionFrameTarget],
  ): Response =>
    [
      sided((side) => reach(side, ...place(side))),
      sided((side) => offer(`${side}Arm`)),
    ];
  switch (kind) {
    case "cover":
      // The backs of both hands lie on the cheeks, so the blow lands on the forearms.
      return [
        reach(
          "left",
          { type: "hand", side: "left", surface: "handBack" },
          own("cheekLeft"),
        ),
        offer("leftArm"),
        reach(
          "right",
          { type: "hand", side: "right", surface: "handBack" },
          own("cheekRight"),
        ),
        offer("rightArm"),
      ];
    case "parry":
      return arm((side) => [
        { type: "hand", side, surface: "palm" },
        { type: "proportional", of: own(region), y: { shares: { forearm: 1 } } },
      ]);
    case "elbowBlock":
      return arm((side) => [
        { type: "elbow", side },
        own(side === "left" ? "ribsLeft" : "ribsRight"),
      ]);
    case "highBlock":
      // The fist is over the temple and the forearm braced before it.
      return arm((side) => [
        { type: "hand", side, surface: "fist" },
        {
          type: "proportional",
          of: own("crown"),
          axes: "heading",
          x: { shares: { headRadius: side === "left" ? 0.9 : -0.9 } },
          z: { shares: { headRadius: 1 } },
        },
      ]);
    case "slip":
      return [sided((side) => head({ x: clear(side === "left" ? 1 : -1) }))];
    case "roll":
      return [head({ y: { shares: { headRadius: -2 } } })];
    case "sway":
      return [head({ z: clear(-1) })];
    case "check":
      return [
        sided((side) =>
          AutoMovieMotionHumanReach.leg({
            side,
            start: "read",
            back: "end",
            fold: 90,
            knee: AutoMovieMotionHumanBend.toward(
              fightPlaces.byHip(side, {
                ahead: { thigh: 1 },
                up: { thigh: 1 },
                out: 24,
              }),
            ),
            stages: [
              {
                type: "goal",
                start: "set",
                end: "release",
                goal: {
                  effector: { type: "knee", side },
                  track: "live",
                  target: fightPlaces.byHip(side, {
                    ahead: { thigh: 1 },
                    out: 24,
                  }),
                },
              },
            ],
          }),
        ),
        sided((side) => offer(`${side}Leg`)),
      ];
    default: {
      const never: never = kind;
      throw new Error(`Unknown defence ${String(never)}.`);
    }
  }
}

type Response = readonly [IAutoMovieMotionHumanOperand, ...IAutoMovieMotionHumanOperand[]];

/** A head's radius and half a hand, with a fist's room between. */
function clear(way: 1 | -1): IAutoMovieMotionFrameTargetProportional.IDistance {
  return { shares: { headRadius: way * 1.3, handBreadth: way * 0.5 } };
}

/** Carry the head off the line by this much, as the trunk leans and the knees give. */
function head(
  place: Pick<IAutoMovieMotionFrameTargetProportional, "x" | "y" | "z">,
): IAutoMovieMotionHumanOperand {
  return AutoMovieMotionHumanTrunk.head({
    goal: {
      effector: { type: "head", point: "crown" },
      target: {
        type: "proportional",
        of: own("crown"),
        axes: "heading",
        ...place,
      },
    },
    lean: true,
    recourse: ["lower"],
    start: "read",
    time: "set",
    holdEnd: "release",
    end: "end",
  });
}

function reach(
  side: AutoMovieHumanSide, effector: IAutoMovieMotionHumanEffector, target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionHumanOperand {
  return AutoMovieMotionHumanReach.arm({
    side,
    start: "read",
    back: "end",
    stages: [
      {
        type: "goal",
        start: "set",
        end: "release",
        goal: { effector, target, align: "contact", track: "live" },
      },
    ],
  });
}

function offer(limb: AutoMovieHumanLimb): IAutoMovieMotionHumanOperand {
  return AutoMovieMotionHumanWeapon.offer({
    limb,
    start: "read",
    end: "release",
  });
}

function own(site: AutoMovieHumanoidRegion): IAutoMovieMotionFrameTarget {
  return { type: "site", site };
}
