import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanWeapon,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { stretchedArm } from "../sport/stretchedArm";
import { fightPlaces } from "./fightPlaces";

/** How one limb delivers a blow. */
export type IFightDrive = Pick<IAutoMovieMotionHumanWeapon.IStrike, "through" | "windup" | "bend" | "impact">;

/** One named blow on any body: its limb, its trunk, its feet and its pace. */
export interface IFightBlow {
  /** The chamber, the bend and the way through the target, for the limb of this side. */
  readonly drive: (side: AutoMovieHumanSide) => IFightDrive;

  /** Metres per second at the contact. */
  readonly speed: number;

  /** Seconds to the chamber, to the contact, past it and back to the guard. */
  readonly seconds: readonly [preparation: number, delivery: number, follow: number, recovery: number];

  /** How much of the blow its preparation shows, 0 to 1. */
  readonly telegraph: number;

  /** Degrees the shoulders turn to bring the striking one ahead; none when absent. */
  readonly turn?: number;

  /**
   * Degrees the body turns on the ball of the standing foot, at the chamber and at the
   * contact, toward the back of the striking side; none when absent.
   */
  readonly spin?: readonly [chamber: number, contact: number];

  /** The feet may step in as far as the target asks. */
  readonly steps?: true;
}

/** The blows by the outcome they name. */
export type FightBlow =
  | "straight" | "hook" | "uppercut" | "palmHeel" | "backfist" | "hammerfist" | "verticalFist"
  | "horizontalElbow" | "risingElbow" | "descendingElbow" | "spinningElbow" | "spinningBackfist" | "headbutt"
  | "side" | "back" | "hookKick" | "crescent" | "axe" | "stomp" | "sweep" | "spinningHookKick"
  | "round" | "push" | "knee";

const STRAIGHT_ON = { x: 0, y: -1, z: 0 };

/** The way into a surface at this many degrees from it. */
const INTO = Math.sin((15 * Math.PI) / 180);
const ALONG = Math.cos((15 * Math.PI) / 180);
const UNDER = Math.sin((25 * Math.PI) / 180);
const STEEP = Math.cos((25 * Math.PI) / 180);

/** Across the target toward the other side of the striking limb, or back toward its own. */
const inward = (side: AutoMovieHumanSide) => ({ x: side === "left" ? -ALONG : ALONG, y: -INTO, z: 0 });
const outward = (side: AutoMovieHumanSide) => ({ x: side === "left" ? ALONG : -ALONG, y: -INTO, z: 0 });

/** Up under the target, or down onto it. */
const RISING = { x: 0, y: -UNDER, z: STEEP };
const FALLING = { x: 0, y: -UNDER, z: -STEEP };

const PUNCH: IFightBlow["seconds"] = [0.06, 0.25, 0.04, 0.35];
const WOUND: IFightBlow["seconds"] = [0.12, 0.25, 0.04, 0.35];
const KICK: IFightBlow["seconds"] = [0.22, 0.11, 0.05, 0.65];

/** An arm staged at a place before the blow. */
const wound = (place: Parameters<typeof stretchedArm.point>[1], through: (side: AutoMovieHumanSide) => IFightDrive["through"], bend?: IAutoMovieMotionHumanReach.IElbow) =>
  (side: AutoMovieHumanSide): IFightDrive => ({
    through: through(side)!, windup: { target: stretchedArm.point(side, place) }, ...(bend === undefined ? {} : { bend }),
  });

/** An elbow staged where the upper arm points, then brought through. */
const elbow = (out: number, up: number, through: (side: AutoMovieHumanSide) => IFightDrive["through"]) =>
  (side: AutoMovieHumanSide): IFightDrive => ({ through: through(side)!, windup: { target: fightPlaces.elbow(side, out, up) } });

/** A foot staged beside the hip before the kick. */
const foot = (place: fightPlaces.IByHip, through: (side: AutoMovieHumanSide) => IFightDrive["through"]) =>
  (side: AutoMovieHumanSide): IFightDrive => ({ through: through(side)!, windup: { target: fightPlaces.byHip(side, place) } });

const strain = (): IFightDrive => {
  const bend = AutoMovieMotionHumanBend.solve();
  return { through: STRAIGHT_ON, windup: { bend }, bend };
};

/**
 * The blows of a standing fighter.
 *
 * Every place is a share of the performer, so that a blow is chambered alike by a child
 * and a giant, and every blow meets the target the caller names. The numbers are
 * authored form.
 */
export const FIGHT_BLOWS: Readonly<Record<FightBlow, IFightBlow>> = {
  straight: { drive: strain, speed: 5.5, seconds: PUNCH, telegraph: 0.6, turn: 35, steps: true },
  hook: {
    drive: (side) => {
      const bend = AutoMovieMotionHumanBend.forearmLevel();
      return { through: inward(side), windup: { bend }, bend };
    },
    speed: 5.5, seconds: PUNCH, telegraph: 0.6, turn: 35, steps: true,
  },
  uppercut: {
    drive: (side) => {
      const bend = AutoMovieMotionHumanBend.arm(side, "hips", 0, 0);
      return { through: RISING, windup: { bend }, bend };
    },
    speed: 5.5, seconds: PUNCH, telegraph: 0.6, turn: 25, steps: true,
  },
  palmHeel: { drive: strain, speed: 5.5, seconds: PUNCH, telegraph: 0.6, turn: 35, steps: true },
  // The fist winds before the other shoulder and swings out.
  backfist: {
    drive: wound({ out: -40, up: 5, stretch: 0.45 }, outward), speed: 5.5, seconds: WOUND, telegraph: 0.6, turn: 25, steps: true,
  },
  // The fist rises over the head and falls with its small finger first.
  hammerfist: {
    drive: wound({ out: 5, up: 60, stretch: 0.65 }, () => FALLING), speed: 5.5, seconds: WOUND, telegraph: 0.6, turn: 20, steps: true,
  },
  // Straight along the midline over a low elbow, with square shoulders.
  verticalFist: {
    drive: (side) => {
      const bend = AutoMovieMotionHumanBend.arm(side, "hips", 0, 0.5);
      return { through: STRAIGHT_ON, windup: { target: stretchedArm.point(side, { out: -20, up: -5, stretch: 0.45 }), bend }, bend };
    },
    speed: 5.5, seconds: PUNCH, telegraph: 0.6, steps: true,
  },
  horizontalElbow: { drive: elbow(75, 0, inward), speed: 5, seconds: WOUND, telegraph: 0.8, turn: 40, steps: true },
  risingElbow: { drive: elbow(5, -70, () => RISING), speed: 5, seconds: WOUND, telegraph: 0.8, turn: 30, steps: true },
  descendingElbow: { drive: elbow(10, 65, () => FALLING), speed: 5, seconds: WOUND, telegraph: 0.8, turn: 25, steps: true },
  spinningElbow: { drive: elbow(80, 0, outward), speed: 5, seconds: [0.31, 0.25, 0.05, 0.35], telegraph: 0.8, spin: [180, 360] },
  spinningBackfist: {
    drive: wound({ out: 60, up: 0, stretch: 0.6 }, outward), speed: 6, seconds: [0.31, 0.25, 0.05, 0.35], telegraph: 0.8, spin: [180, 360],
  },
  headbutt: {
    drive: () => ({
      through: STRAIGHT_ON,
      windup: { target: { type: "proportional", of: { type: "site", site: "forehead" }, axes: "heading", z: { shares: { headRadius: -1 } } } },
    }),
    speed: 4, seconds: WOUND, telegraph: 0.8,
  },
  // The knee is raised across the body, then the hip turns over and the heel goes along the line.
  side: {
    drive: foot({ ahead: { thigh: 0.7 }, up: { shank: -0.3 }, out: -20 }, () => STRAIGHT_ON),
    speed: 7, seconds: [0.5, 0.27, 0.05, 0.65], telegraph: 0.8, spin: [-40, -80],
  },
  back: {
    drive: foot({ ahead: { thigh: 0.5 }, up: { shank: -0.6 } }, () => STRAIGHT_ON),
    speed: 7, seconds: [0.45, 0.2, 0.05, 0.65], telegraph: 0.8, spin: [110, 180],
  },
  // The leg goes out past the target and its heel comes back across it.
  hookKick: {
    drive: foot({ ahead: { thigh: 1, shank: 0.5 }, out: -35 }, outward), speed: 8, seconds: [0.3, 0.15, 0.05, 0.65], telegraph: 0.8,
  },
  crescent: {
    drive: foot({ ahead: { thigh: 0.8, shank: 0.7 }, out: 40 }, inward), speed: 8, seconds: [0.3, 0.15, 0.05, 0.65], telegraph: 0.8,
  },
  axe: {
    drive: foot({ ahead: { thigh: 0.6, shank: 0.6 }, up: { thigh: 0.6, shank: 0.6 } }, () => FALLING),
    speed: 7, seconds: [0.32, 0.2, 0.05, 0.65], telegraph: 0.8,
  },
  stomp: {
    drive: foot({ ahead: { thigh: 0.6 }, up: { shank: -0.4 } }, () => STRAIGHT_ON), speed: 5, seconds: [0.3, 0.2, 0, 0.5], telegraph: 0.8,
  },
  sweep: {
    drive: foot({ ahead: { thigh: 0.6 }, up: { thigh: -0.85, shank: -0.9 }, out: 45 }, inward),
    speed: 6, seconds: [0.25, 0.2, 0.05, 0.6], telegraph: 0.8,
  },
  spinningHookKick: {
    drive: foot({ ahead: { thigh: 1, shank: 0.5 }, out: -35 }, outward), speed: 8, seconds: [0.55, 0.2, 0.05, 0.65], telegraph: 0.8, spin: [220, 360],
  },
  // The shin comes round from a folded knee at the height of the hip.
  round: {
    drive: (side) => ({
      through: STRAIGHT_ON,
      windup: {
        target: fightPlaces.byHip(side, { ahead: { thigh: 1 }, up: { shank: -0.7 } }),
        bend: AutoMovieMotionHumanBend.toward(fightPlaces.byHip(side, { ahead: { thigh: 1 } })),
      },
    }),
    speed: 10, seconds: KICK, telegraph: 1,
  },
  // The knee comes up in front and the ball of the foot pushes along the line.
  push: {
    drive: (side) => ({
      through: STRAIGHT_ON, impact: 0.8,
      bend: AutoMovieMotionHumanBend.toward(fightPlaces.byHip(side, { ahead: { thigh: 1 }, up: { thigh: 1 } })),
      windup: {
        target: fightPlaces.byHip(side, { ahead: { thigh: 1 }, up: { shank: -1 } }),
        bend: AutoMovieMotionHumanBend.toward(fightPlaces.byHip(side, { ahead: { thigh: 1 } })),
      },
    }),
    speed: 8, seconds: [0.2, 0.13, 0.05, 0.65], telegraph: 0.8,
  },
  knee: {
    drive: foot({ ahead: { thigh: 0.7 }, up: { shank: -0.5 } }, () => STRAIGHT_ON), speed: 5.5, seconds: [0.13, 0.09, 0.04, 0.65],
    telegraph: 0.8, steps: true,
  },
};
