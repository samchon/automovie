import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartEntered,
  IAutoMovieMotionHumanWeapon,
} from "@automovie/interface";

import { AutoMovieMotionHumanGuard } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import { FIGHT_BLOWS } from "./FIGHT_BLOWS";
import type { FightBlowKind } from "./FightBlowKind";
import type { IFightDrive } from "./IFightDrive";

/**
 * What one named blow brings for the limb of its side: the chamber, the trunk, the feet,
 * the speed and the seconds.
 *
 * @param blow The blow.
 * @param role The limb of the leading or of the rear side.
 * @param p What the caller chose, which goes before the blow's own.
 * @returns The blow's delivery, its body and its layers.
 */
export function fightBlow(
  blow: FightBlowKind,
  role: "lead" | "rear",
  p: fightBlow.IChosen,
): fightBlow.IDelivered {
  const { drive, speed, seconds, telegraph, turn, spin, steps } = FIGHT_BLOWS[blow];
  // A feint shows part of the way and goes nowhere past it.
  const feint = p.outcome.type === "feint";
  const sided = (
    declare: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand,
  ): IAutoMovieMotionHumanOperand =>
    p.lead === undefined
      ? AutoMovieMotionHumanReach.side(
          AutoMovieMotionHumanGuard.stance(role),
          declare("left"),
          declare("right"),
        )
      : declare(
          role === "lead" ? p.lead : AutoMovieMotionHumanSide.other(p.lead),
        );
  return {
    drive, telegraph, tracking: "corrected",
    ...(steps === undefined || feint ? {} : { recourse: ["step"] }),
    speed: p.speed ?? speed,
    preparation: p.preparation ?? seconds[0],
    delivery: p.delivery ?? seconds[1],
    followSeconds: feint ? 0 : (p.followSeconds ?? seconds[2]),
    follow: feint || seconds[2] === 0 ? 0 : (p.follow ?? 0.04),
    recovery: p.recovery ?? seconds[3],
    body: p.body ?? (spin === undefined ? AutoMovieMotionHumanBase.entered() : sided((
      side,
    ) => pivoting(side, spin, blow))),
    layers: [
      ...(p.layers ?? []),
      ...(turn === undefined ? [] : [sided((side) => AutoMovieMotionHumanTrunk.turn({
        start: "start", end: "end", rise: { start: "start", end: "impact" }, fall: { start: "through", end: "end" },
        by: { type: "yaw", from: "hips", degrees: side === "left" ? -turn : turn }, righting: true,
      }))]),
    ],
  };
}

/** Companion types of {@link fightBlow}. */
export namespace fightBlow {
  /** What a caller may put in place of the blow's own. */
  export interface IChosen {
    outcome: IAutoMovieMotionHumanWeapon.IStrike["outcome"];
    lead?: AutoMovieHumanSide;

    /**
     * Metres per second at the contact.
     *
     * @exclusiveMinimum 0
     */
    speed?: number;

    /**
     * Metres past the contact.
     *
     * @minimum 0
     */
    follow?: number;

    /**
     * Seconds to the chamber.
     *
     * @minimum 0
     */
    preparation?: number;

    /**
     * Seconds from the chamber to the contact.
     *
     * @exclusiveMinimum 0
     */
    delivery?: number;

    /**
     * Seconds past the contact.
     *
     * @minimum 0
     */
    followSeconds?: number;

    /**
     * Seconds back to the guard.
     *
     * @exclusiveMinimum 0
     */
    recovery?: number;

    /** The feet and the trunk under the blow. */
    body?: IAutoMovieMotionHumanOperand | IAutoMovieMotionHumanPartEntered;

    /** Movements beside the blow. */
    layers?: readonly IAutoMovieMotionHumanOperand[];
  }

  export interface IDelivered {
    drive: (side: AutoMovieHumanSide) => IFightDrive;
    telegraph: number;
    tracking: "corrected";
    recourse?: IAutoMovieMotionHumanWeapon.IStrike["recourse"];
    speed: number;
    follow: number;
    preparation: number;
    delivery: number;
    followSeconds: number;
    recovery: number;
    body: IAutoMovieMotionHumanOperand | IAutoMovieMotionHumanPartEntered;
    layers: readonly IAutoMovieMotionHumanOperand[];
  }
}

/**
 * The body turns over the ball of the standing foot, and the foot of the striking side
 * travels round and stands where it stood.
 */
function pivoting(
  side: AutoMovieHumanSide, [chamber, contact]: readonly [number, number], blow: FightBlowKind,
): IAutoMovieMotionHumanOperand {
  const other = AutoMovieMotionHumanSide.other(side);
  const back: 1 | -1 = side === "left" ? 1 : -1;
  const foot = { type: "foot", side, point: "sole" } as const;
  const kicks = blow !== "spinningElbow" && blow !== "spinningBackfist";
  const whole = contact === 360;
  return AutoMovieMotionHumanBase.support<string>({
    balance: "free", ends: "standing",
    contacts: [
      { effector: { type: "foot", side: other, point: "ball" }, kind: "pivot" },
      { effector: foot, end: "launch" },
      {
        effector: foot, start: kicks ? "through" : "impact",
        target: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
      },
    ],
    keys: [
      // The striking side's knee is up as its foot goes round.
      { time: "chamber", posture: { yaw: back * chamber, joints: { [`${side}LowerLeg`]: { flexion: 50 } } } },
      { time: "impact", posture: { yaw: back * contact, joints: {} } },
      // A whole turn ends in the stance it began in. A part of one is turned back.
      ...(whole ? [{ time: "end", posture: { yaw: back * contact, joints: {} } }] : [{ time: "end", posture: "entered" as const }]),
    ],
  });
}
