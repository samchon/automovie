import { AutoMovieArchetypeExerciseBall } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieMotionHumanPlay, IAutoMovieMotionPerformance } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanLoaded as Loaded } from "../../../templates/activity/exercise/AutoMovieMotionHumanLoaded";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanFloor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { exerciseSeen as seen } from "../internal/exerciseSeen";
import { exerciseWeight as weight } from "../internal/exerciseWeight";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const { BEHIND, HIPS, SIDES, UP } = seen;

/** Each case judges where the weight is, what carries the body and how far each part goes. */
export function loadedFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...([5, 15] as const).map((aside) =>
      seen.play(`loaded-farmers-carry-${aside}`, Loaded.farmersCarry({
        load: weight.PAIR, route: { target: socialActCase.world(0, 0, WAY) }, seconds: 4, hold: 0.6, aside,
      }), [
        seen.lasts("start", "arrive", 4), seen.lasts("arrive", "end", 0.6),
        ...weight.carried(seen.through("start", "end")),
        seen.upright(["start", STEP, "arrive", "end"], 15),
        { type: "travel", measure: "floor", point: HIPS, from: "start", to: "arrive", minimum: WAY - 0.05, maximum: WAY + 0.05 },
        ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
          seen.bent(`${side}LowerArm`, ["arrive", "end"], -5, 25),
          // The arm hangs out by the stated angle from the plumb, and the weight stays off the floor.
          {
            type: "past", point: seen.joint(`${side}Hand`), of: seen.joint(`${side}UpperArm`), along: UP, as: "share",
            during: seen.at("arrive", "end"), minimum: -1, maximum: -Math.cos(((aside + 10) * Math.PI) / 180),
          },
          {
            type: "past", point: seen.joint(`${side}Hand`), of: seen.joint(`${side}UpperArm`), along: seen.outward(side), as: "share",
            during: seen.at("arrive", "end"), minimum: Math.sin(((aside - 5) * Math.PI) / 180), maximum: Math.sin(((aside + 5) * Math.PI) / 180),
          },
          seen.past({ type: "site", prop: weight.PAIR.props[side], site: "grip" }, FLOOR, UP, ["arrive", "end"], 0.4),
        ]),
        { type: "end", base: "standing" },
      ], { props: SIDES.map((side) => weight.dumbbell(side, 20)) })),
    seen.play("loaded-medicine-ball-slam", Loaded.medicineBallSlam({ ...SLAMS, count: 2 }), [
      seen.order("eccentricStart1", "bottom1", "concentricStart1", "risen1", "overhead1", "driven1", "thrown1", "top1", "eccentricStart2", "thrown2", "top2", "release"),
      seen.lasts("eccentricStart1", "bottom1", PACE.eccentricDuration), seen.lasts("concentricStart1", "overhead1", PACE.concentricDuration),
      seen.lasts("overhead1", "thrown1", SLAMS.slam), seen.lasts("thrown1", "top1", SLAMS.rebound),
      ...swung(),
      // It bounces once and is back in the hands for the next one.
      { type: "touches", a: BALL, b: { type: "world", point: { x: 0, y: RADIUS, z: 0 }, normal: UP }, on: "surface", within: 0.03, count: 1, during: seen.through("thrown1", "top1") },
      ...onBall(["eccentricStart1", "bottom1", "overhead1", "driven1", "top1", "eccentricStart2", "bottom2", "overhead2", "top2"]),
      ...SIDES.map((side) => seen.still(seen.sole(side), "enter", "top2")),
      { type: "end", base: "standing" },
    ], { props: [ball({ drop: 1.8, rise: 1 })], before: TAKEN }),
    seen.play("loaded-medicine-ball-slam-dead", Loaded.medicineBallSlam({ ...SLAMS, count: 1, leaves: 9 }), [
      ...swung(), ...onBall(["eccentricStart1", "bottom1", "overhead1", "driven1"]),
      // A ball that does not bounce stays down, and the performer stands up without it.
      seen.past(BALL, FLOOR, UP, ["top1", "relax"], RADIUS - 0.03, RADIUS + 0.05), seen.upright(["top1"], 15),
      { type: "end", base: "standing" },
    ], { props: [ball({ drop: 1.8, rise: 0 })], before: TAKEN }),
    ...SIDES.map((side) => {
      const free = AutoMovieMotionHumanSide.other(side);
      const held: IMotionFeaturePoint = { type: "site", prop: weight.PAIR.props[side], site: "grip" };
      return seen.play(`loaded-turkish-get-up-${side}`, Loaded.turkishGetUp({ ...GET_UP, side, weight: weight.PAIR.props[side] }), [
        seen.order("concentricStart1", ...WAY_UP, "eccentricStart1", ...WAY_DOWN, "release"),
        seen.lasts("concentricStart1", "top1", GET_UP.tempo.concentricDuration), seen.lasts("top1", "eccentricStart1", GET_UP.pause),
        seen.lasts("eccentricStart1", "bottom1", GET_UP.tempo.eccentricDuration),
        { type: "meet", a: { type: "socket", socket: sided("grip", side) }, b: held, during: seen.through("enter", "relax") },
        // The weight stands straight over its shoulder in every position.
        {
          type: "past", point: seen.joint(`${side}Hand`), of: seen.joint(`${side}UpperArm`), along: UP, as: "share",
          during: seen.at("concentricStart1", ...WAY_UP, ...WAY_DOWN), minimum: Math.cos(Math.PI / 12),
        },
        seen.bent(`${side}LowerArm`, ["concentricStart1", ...WAY_UP, ...WAY_DOWN], -5, 20),
        seen.foot(side, true, seen.through("concentricStart1", "bottom1")),
        seen.still(seen.sole(side), "concentricStart1", "bottom1"),
        bears(free, "Hand", "propped1", "knelt1", true), bears(free, "Hand", "rose1", "lowered1", false), bears(free, "Hand", "handed1", "sat1", true),
        bears(free, "LowerLeg", "knelt1", "rose1", true), bears(free, "LowerLeg", "lowered1", "handed1", true),
        // From sitting the hips go up into the bridge, over the knee and to the stand, and back.
        seen.rises(HIPS, "propped1", "bridged1", 0.12), seen.rises(HIPS, "knelt1", "top1", 0.3),
        seen.rises(HIPS, "top1", "bottom1", -1.2, -0.6),
        seen.bent(`${free}UpperLeg`, ["bridged1", "swept1"], -20, 15), seen.bent(`${free}LowerLeg`, ["bridged1", "swept1"], -5, 20),
        seen.bent(`${side}LowerLeg`, ["rose1", "lowered1"], 75, 105), seen.upright(["rose1", "top1", "eccentricStart1", "lowered1"], 15),
        ...SIDES.flatMap((leg) => [seen.bent(`${leg}LowerLeg`, ["top1", "eccentricStart1"], -5, 15), seen.foot(leg, true, seen.at(seen.between("top1", "eccentricStart1")))]),
        seen.level(HIPS, seen.joint("head"), ["concentricStart1", "bottom1"]),
        { type: "end", base: "lying" },
      ], {
        props: [weight.dumbbell(side, 8)],
        // Down over the free hand and hip, with the weight in the other hand.
        before: [AutoMovieMotionHumanFloor.lieDown({ from: "standing", kind: "supine", side: free, lead: free, kneel: 1.4, stage: 1.4, hold: 0.5 })],
      });
    }),
  ];
}

/** How far the carry goes, metres. */
const WAY = 3;
const STEP: IMotionFeatureCase.Instant = seen.between("start", "arrive");

const FLOOR: IMotionFeaturePoint = { type: "world", point: { x: 0, y: 0, z: 0 } };

const PACE = { eccentricDuration: 1, bottomPauseDuration: 0.1, concentricDuration: 0.8 } as const;
const SLAMS = { ball: "ball", pause: 0.4, enter: 1, release: 1, tempo: PACE, slam: 0.3, rebound: 0.6 } as const;
const GET_UP = {
  count: 1, pause: 1, enter: 1.5, release: 1.5, tempo: { eccentricDuration: 8, bottomPauseDuration: 0.5, concentricDuration: 8 },
} as const;
const WAY_UP = ["propped1", "bridged1", "knelt1", "rose1", "top1"] as const;
const WAY_DOWN = ["lowered1", "handed1", "swept1", "sat1", "bottom1"] as const;

const RADIUS = 0.115;
const BALL: IMotionFeaturePoint = { type: "site", prop: "ball", site: "grip" };

/** A filled ball of 4 kg that waits at the height of the hips. */
function ball(rebound: AutoMovieArchetypeExerciseBall.IRebound): IAutoMovieMotionPerformance.IProp {
  return socialActCase.loose("ball", AutoMovieArchetypeExerciseBall.create({
    location: here(), id: "ball", fill: "solid", diameter: 2 * RADIUS, mass: 4, material: "rubber", rebound,
  }), socialActCase.at(0, 0.9, 0.3));
}

/** The performer takes the ball with one hand and then the other. */
const TAKEN: readonly IAutoMovieMotionHumanPlay[] = SIDES.map((hand) =>
  AutoMovieMotionHumanHandling.pickUp({ prop: "ball", handle: `${hand}Grip`, hand, lift: 0, reach: 0.45 }));

/** Both palms lie on the ball. */
function onBall(instants: readonly IMotionFeatureCase.Instant[]): readonly IMotionFeaturePromise[] {
  return SIDES.map((side) =>
    ({ type: "apart", a: seen.spot(sided("palm", side)), b: BALL, during: seen.at(...instants), minimum: RADIUS - 0.02, maximum: RADIUS + 0.03 }));
}

/** The first swing: the hips back and low, the body tall with the ball behind the head, and down again. */
function swung(): readonly IMotionFeaturePromise[] {
  return [
    seen.past(seen.sole("left"), HIPS, seen.AHEAD, ["bottom1", "thrown1"], 0.05),
    seen.past(HIPS, BALL, UP, ["bottom1", "thrown1"], 0.05),
    seen.past(BALL, seen.spot("crown"), UP, ["overhead1"], 0), seen.past(BALL, seen.spot("crown"), BEHIND, ["overhead1"], 0),
    seen.rises(HIPS, "bottom1", "overhead1", 0.1), seen.rises(HIPS, "overhead1", "thrown1", -0.6, -0.1),
    ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
      seen.bent(`${side}LowerLeg`, ["bottom1", "thrown1"], 45, 75), seen.bent(`${side}LowerLeg`, ["overhead1"], -5, 10),
      seen.past(seen.spot(sided("heel", side)), FLOOR, UP, ["overhead1"], 0.04),
      seen.foot(side, true, seen.through("eccentricStart1", "top1")),
    ]),
  ];
}

/** A hand or a knee is on the floor in the middle between two instants, or is not. */
function bears(
  side: AutoMovieHumanSide, part: "Hand" | "LowerLeg", from: string, to: string, open: boolean,
): IMotionFeaturePromise {
  return { type: "contact", part: `${side}${part}`, open, during: seen.at(seen.between(from, to)) };
}
