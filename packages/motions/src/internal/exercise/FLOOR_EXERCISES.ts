import type { AutoMovieBodySide } from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { OPEN } from "../statement/OPEN";
import { OPEN_TURNS } from "../statement/OPEN_TURNS";
import { ZERO } from "../statement/ZERO";
import { shifted } from "../statement/shifted";
import { BACK_PARTS } from "../whole-body/BACK_PARTS";
import { FEET } from "../whole-body/FEET";
import { FINGERS } from "../whole-body/FINGERS";
import { HANGING } from "../whole-body/HANGING";
import { HEADINGS } from "../whole-body/HEADINGS";
import { SIDES } from "../whole-body/SIDES";
import type { floorWays } from "../whole-body/floorWays";
import { otherOf } from "../whole-body/otherOf";
import { outOf } from "../whole-body/outOf";
import type { IExerciseCourse } from "./IExerciseCourse";
import { STANDS } from "./STANDS";
import type { exerciseBody } from "./exerciseBody";
import { pushUp } from "./pushUp";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IBody = exerciseBody.IBody;
type IPose = IExerciseCourse.IPose;

/**
 * Exercises and holds on the ground. The body goes down from standing and stays down, except in the
 * sun salutation.
 *
 * All lengths, degrees and seconds are chosen. Two repetitions are usual. Where the sides take
 * turns, a position has the name of the side with the number of the repetition.
 */
export const FLOOR_EXERCISES = {
  pushUp: (p) => pushUp(p, {}, { hips: p.legs({ y: -0.731, z: 0.075 }), chest: p.legs({ z: 0.403 }) }, 0.323),
  widePushUp: (p) => pushUp(p, { palms: (side, span) => p.floor.palm(side, p.legs({ x: 0.387, z: 0.538 }), span) }, { hips: p.legs({ y: -0.753, z: 0.075 }), chest: p.legs({ z: 0.403 }) }, 0.301),
  // The hips stay high, and the head goes down between the hands.
  pikePushUp: (p) => pushUp(p, {
    back: p.leg(-0.481), passes: { hips: p.legs({ y: -0.194, z: -0.108 }), chest: p.legs({ z: 0.097 }) }, pose: { hips: p.legs({ z: -0.075 }), chest: p.legs({ z: 0.097 }), arms: HANGING, hands: FREE, feet: [p.floor.chestUp(p.leg(0.71))] },
  }, { hips: p.legs({ y: -0.14, z: 0.14 }), chest: p.legs({ z: 0.247 }) }, 0.559),
  sidePlank, sunSalutation,
  // One line from the head to the heels, which stays for two seconds.
  plank: (p) => onFloor(p.floor.plank(), ["leftPalm", "rightPalm", "leftToePads", "rightToePads"], [{ ...p.floor.front(), name: "held", arrives: 2 }]),
  mountainClimber,
  // The shoulders curl off the ground while the lower back stays.
  crunch: (p) => risen(p, ["curl", "lower"], { hips: p.legs({ y: -0.892, z: SEAT }), chest: p.legs({ z: -0.828 }), arms: [70, 5], feet: [p.floor.chestUp(p.leg(0.183))] }, 0.6, ["upperBack", "headBack"]),
  // The trunk comes up toward the knees.
  sitUp: (p) => risen(p, ["up", "down"], { hips: p.legs({ y: -0.882, z: SEAT }), chest: p.legs({ z: SEAT }), arms: [70, 5], feet: [p.floor.chestUp(p.leg(0.441))] }, 1, ["lowerBack", "upperBack", "headBack"]),
  bicycleCrunch, lyingLegRaise,
  // The hips go up into one line with the thighs over feet and shoulders that stay.
  gluteBridge: (p) => risen(p, ["bridge", "lower"], { hips: p.legs({ y: -0.645, z: -0.57 }), chest: p.legs({ z: -0.839 }), arms: HANGING, feet: [p.floor.chestUp(p.leg(0.258))] }, 0.7, ["seat", "lowerBack"]),
  russianTwist, birdDog, forearmPlank, hollowHold, deadBug, superman,
} as const satisfies Record<string, (p: IBody) => IExerciseCourse>;

/** From the front support the body turns over the hand that works, the other hand points up, and it stays so for two seconds. */
function sidePlank(p: IBody): IExerciseCourse {
  const { side, other, out } = p;
  const down: floorWays.IWay = p.floor.plank();
  const pose: IPose = {
    hips: null, chest: p.legs({ x: 0.215 * out, z: 0.333 }), arms: HANGING, hands: { [side]: {}, [other]: { fingers: FINGERS.flat, at: { ...p.reach(1.31, 0.345, 0), fingers: HEADINGS.outward, palm: HEADINGS.ahead } } },
    feet: [p.floor.raised("hips", p.legs({ x: 0.183 * out, y: 0.538, z: 0.011 })), p.floor.chestUp(p.leg(0.71)), p.floor.raised(`${side}UpperArm`, p.legs({ y: 0.591 })), p.floor.raised(`${other}UpperArm`, p.legs({ y: 1 }))],
  };
  return {
    positions: [...down.positions, { ...pose, name: "sided", arrives: 0.7 }, { ...pose, name: "held", arrives: 2 }],
    contacts: [
      ...down.contacts, down.on(`${side}Palm`, null), ...[`${other}Palm`, `${other}ToePads`, `${side}ToePads`].map((part) => down.on(part, "plank")),
      // The lower foot rolls onto its edge.
      { ...down.on(`${side}ToePads`, null), from: "plank", hold: { x: ZERO, y: ZERO, z: ZERO, ...OPEN_TURNS } },
    ],
    balanced: [...down.balanced, { from: "sided", to: null }],
  };
}

/** Hands up, fold, front support, down, chest up, hips up, feet back to the hands, and up again, once. */
function sunSalutation(p: IBody): IExerciseCourse {
  const { side, other } = p;
  const down: floorWays.IWay = p.floor.plank();
  const reach: IPose = { hips: p.legs({ z: -0.022 }), arms: [170, 5], hands: { left: FLAT, right: FLAT } };
  const between: IPose = { hips: p.legs({ y: -0.387, z: -0.161 }), chest: p.legs({ z: 0.129 }), arms: HANGING, hands: FREE };
  const bent = (hips: IPose["hips"], chest: number, up: number): IPose => ({ hips, chest: p.legs({ z: chest }), arms: HANGING, hands: FREE, feet: [p.floor.chestUp(p.leg(up))] });
  const step = (foot: AutoMovieBodySide): IPose => ({ ...between, feet: [p.footRaised(foot, p.legs({ y: 0.108, z: -0.46 }))] });
  return {
    positions: [
      { ...reach, name: "raised", arrives: 0.6 }, ...down.positions,
      { ...bent(p.legs({ y: -0.731, z: 0.075 }), 0.403, 0.323), name: "lowered", arrives: 0.6 }, { ...bent(p.legs({ y: -0.785, z: 0.129 }), 0.376, 0.495), name: "upward", arrives: 0.6 }, { ...bent(p.legs({ y: -0.14, z: -0.258 }), -0.022, 0.613), name: "downward", arrives: 0.8 },
      { ...step(side), name: "firstIn", arrives: 0.3 }, { ...between, name: "firstBy", arrives: 0.3 }, { ...step(other), name: "secondIn", arrives: 0.3 }, { ...bent(p.legs({ y: -0.194, z: -0.129 }), 0.022, 0.516), name: "folded", arrives: 0.4 },
      { ...reach, name: "reached", arrives: 0.8 }, { name: "rest", arrives: 0.6, ...STANDS },
    ],
    contacts: [
      ...down.contacts, ...SIDES.map((hand) => down.on(`${hand}Palm`, "folded")), down.on(`${side}ToePads`, "downward"), down.on(`${other}ToePads`, "firstBy"),
      p.footing(`${side}ToePads`, {}, { from: "firstBy", to: null, sets: null }), p.footing(`${side}Heel`, {}, { from: "folded", to: null, sets: "firstBy" }), ...p.stands(other, "folded", null),
    ],
    balanced: [...down.balanced, { from: "folded", to: null }],
  };
}

/** In the front support one knee after the other is drawn toward the chest, and is back at `<side>Back<n>`. */
function mountainClimber(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.plank();
  const top: IPose = p.floor.front();
  const ways = turnsOf(p).map((way) => ({ ...way, back: `${way.side}Back${way.n}` }));
  return {
    positions: [
      ...down.positions,
      ...ways.flatMap(({ side, name, back }) => [{ ...top, feet: [p.floor.chestUp(p.leg(0.559)), p.footRaised(side, p.legs({ y: 0.194, z: -0.323 }))], name, arrives: 0.5 }, { ...top, name: back, arrives: 0.5 }]),
    ],
    contacts: [...down.contacts, ...SIDES.map((side) => down.on(`${side}Palm`, null)), ...SIDES.flatMap((side) => leaving(down, `${side}ToePads`, "plank", ways, (way) => way.side === side))],
    balanced: down.balanced,
  };
}

/** The shoulders to the knee of the other side while the other leg goes out, with both feet in the air. */
function bicycleCrunch(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.supine();
  // A hand that holds the head from behind.
  const hands = p.both({ from: "head", ...p.reach(0.138, 0.138, -0.172), fingers: { x: -0.8, y: 0.6, z: 0 }, palm: HEADINGS.ahead });
  return {
    positions: [
      ...down.positions,
      ...turnsOf(p).map(({ side, name }, index) => ({
        hips: p.legs({ y: -0.882, z: SEAT }), chest: p.legs({ z: -0.828 }), arms: HANGING, hands, name, arrives: index === 0 ? 0.8 : 0.6,
        feet: [
          p.floor.raised(`${otherOf(side)}UpperArm`, p.legs({ y: 0.409 })), p.floor.raised(`${side}UpperArm`, p.legs({ y: 0.215 })), p.floor.raised(`${side}LowerLeg`, p.legs({ y: 0.548, z: -0.376 })), p.floor.raised(`${side}Foot`, p.legs({ y: 0.538 })),
          p.floor.raised(`${otherOf(side)}Foot`, p.legs({ y: 0.323, z: 0.355 })),
        ],
      })),
    ],
    contacts: [...down.contacts, ...["seat", "lowerBack"].map((part) => down.on(part, null)), ...["upperBack", "headBack", ...FEET].map((part) => down.on(part, "supine"))],
    balanced: down.balanced,
  };
}

/** Both straight legs go up until they stand square to the ground, and come down to a hand over it. */
function lyingLegRaise(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.supine();
  const legs = (y: number, z: number): IPose => ({ ...p.floor.lying(), feet: [p.floor.chestUp(p.leg(0.118)), ...SIDES.map((side) => p.floor.raised(`${side}Foot`, p.legs({ y, z })))] });
  const [low, high]: readonly [IPose, IPose] = [legs(0.129, 0.376), legs(1.032, -0.516)];
  return {
    positions: [
      ...down.positions, { ...low, name: "straight", arrives: 0.8 }, ...p.times(2).flatMap((n) => [{ ...high, name: `raise${n}`, arrives: 1 }, { ...high, name: `held${n}`, arrives: 0.3 }, { ...low, name: `lower${n}`, arrives: 1.2 }]),
    ],
    contacts: [...down.contacts, ...BACK_PARTS.map((part) => down.on(part, null)), ...FEET.map((part) => down.on(part, "supine"))], balanced: down.balanced,
  };
}

/** The trunk leans back on the seat and turns to one side and the other over still hips. */
function russianTwist(p: IBody): IExerciseCourse {
  const hands = p.both({ ...p.reach(0.069, 0, 0.603), fingers: HEADINGS.ahead, palm: HEADINGS.inward });
  return onFloor(p.floor.seated(), ["seat", ...FEET], turnsOf(p).map(({ side, name }) => ({
    hips: p.legs({ y: -0.882, z: SEAT }), chest: p.legs({ z: -0.699 }), arms: HANGING, hands, name, arrives: 0.7,
    feet: [p.floor.raised(`${otherOf(side)}UpperArm`, p.legs({ z: -0.656 })), p.floor.raised(`${side}UpperArm`, p.legs({ z: -0.925 }))],
  })));
}

/** On hands and knees one hand reaches ahead while the foot of the other side reaches back: `<hand>Out<n>`, `<hand>Held<n>` and `<hand>Back<n>`. */
function birdDog(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.fours();
  const rests: IPose = p.floor.allFours();
  const ways = p.times(2).flatMap((n) => [p.side, p.other].map((hand) => ({ hand, foot: otherOf(hand), n, back: `${hand}Back${n}` })));
  return {
    positions: [
      ...down.positions,
      ...ways.flatMap(({ hand, foot, n, back }): readonly IExerciseCourse.IPosition[] => {
        const pose: IPose = { ...rests, hands: { ...FREE, [hand]: { ...FLAT, at: p.overhead } }, feet: [p.floor.raised(`${foot}Foot`, p.legs({ y: 0.538, z: -0.86 }))] };
        return [{ ...pose, name: `${hand}Out${n}`, arrives: 0.8 }, { ...pose, name: `${hand}Held${n}`, arrives: 0.4 }, { ...rests, name: back, arrives: 0.8 }];
      }),
    ],
    contacts: [
      ...down.contacts, ...SIDES.flatMap((side) => [
        ...leaving(down, `${side}Palm`, "fours", ways, ({ hand }) => hand === side), ...["Knee", "ToePads"].flatMap((end) => leaving(down, `${side}${end}`, "fours", ways, ({ foot }) => foot === side)),
      ]),
    ],
    balanced: [...down.balanced, { from: "fours", to: null }],
  };
}

/** From the front the elbows come under the shoulders, and one line from head to heels rests on forearms and toes for two and a half seconds, once: `props`, `raised`, `held` and `lies`. */
function forearmPlank(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.prone();
  const hands = { left: FLAT, right: FLAT } as const;
  const span = { from: "props", to: "lies", sets: "prone" } as const;
  const pose: IPose = { hips: p.legs({ y: -0.758, z: 0.059 }), chest: p.legs({ z: 0.387 }), arms: HANGING, hands, feet: [p.floor.chestUp(p.leg(0.29))] };
  return {
    positions: [
      ...down.positions, { hips: p.legs({ y: -0.871, z: 0.022 }), chest: p.legs({ z: 0.355 }), arms: HANGING, hands, feet: [p.floor.chestUp(p.leg(0.269))], name: "props", arrives: 1 },
      { ...pose, name: "raised", arrives: 0.8 }, { ...pose, name: "held", arrives: 2.5 }, { ...p.floor.flat(), name: "lies", arrives: 1 },
    ],
    contacts: [
      ...down.contacts, ...FRONTS.flatMap((part) => [down.on(part, "props"), p.floor.lain(part, { from: "lies", to: null, sets: "held" })]),
      ...SIDES.flatMap((side): readonly IContact[] => [
        down.on(`${side}ToePads`, null), p.floor.palm(side, p.legs({ x: 0.194, z: 0.914 }), span),
        { a: shifted(p.ground, p.legs({ x: 0.214 * outOf(side), z: 0.599 })), b: p.part(`${side}Elbow`), hold: { x: ZERO, y: ZERO, z: ZERO, ...OPEN_TURNS }, ...span },
        // The whole forearm lies there.
        { a: p.ground, b: p.part(`${side}Forearm`), hold: { ...OPEN_TURNS, x: OPEN, y: ZERO, z: OPEN }, ...span },
      ]),
    ],
    balanced: down.balanced,
  };
}

/** On the back alone the straight arms, the shoulders and the straight legs come off the ground and stay so, once: `hollow`, `held` and `lies`. */
function hollowHold(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.supine();
  const pose: IPose = {
    hips: p.legs({ y: -0.882, z: SEAT }), chest: p.legs({ z: -0.839 }), arms: OVER, hands: p.both(p.overhead, FINGERS.flat), feet: [p.floor.chestUp(p.leg(0.183)), ...SIDES.map((side) => p.floor.raised(`${side}Foot`, p.legs({ y: 0.376, z: 0.344 })))],
  };
  return {
    positions: [...down.positions, { ...pose, name: "hollow", arrives: 1.2 }, { ...pose, name: "held", arrives: 2.5 }, { ...p.floor.lying(), name: "lies", arrives: 1.2 }],
    contacts: [
      ...down.contacts, down.on("seat", null), down.on("lowerBack", null), ...FEET.map((part) => down.on(part, "supine")), ...SIDES.map((side) => p.footing(`${side}Heel`, p.legs({ z: 0.376 }), { from: "lies", to: null, sets: "held" })),
      ...["upperBack", "headBack"].map((part) => p.floor.lain(part, { from: "lies", to: null, sets: "held" })),
    ],
    balanced: down.balanced,
  };
}

/** On the back with arms and thighs upright, one arm and the leg of the other side go down until they are just off the ground, and then the other two: `bottom<n>`, `held<n>`, `top<n>` and `rest<n>`. */
function deadBug(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.supine();
  const thighUp = (leg: AutoMovieBodySide) => [p.floor.raised(`${leg}LowerLeg`, p.legs({ y: 0.581, z: SEAT })), p.floor.raised(`${leg}Foot`, p.legs({ y: 0.581, z: -0.086 }))];
  const hands = p.both({ ...p.reach(0.345, 0.345, 0.983), fingers: HEADINGS.ahead, palm: HEADINGS.inward }, FINGERS.flat);
  const ready: IPose = { ...p.floor.lying(), arms: [90, 0], hands, feet: [p.floor.chestUp(p.leg(0.118)), ...SIDES.flatMap(thighUp)] };
  return {
    positions: [
      ...down.positions, { ...ready, name: "ready", arrives: 1.2 },
      ...p.times(2).flatMap((n): readonly IExerciseCourse.IPosition[] => {
        const arm: AutoMovieBodySide = n % 2 === 1 ? p.side : p.other;
        const low: IPose = { ...ready, hands: { ...hands, [arm]: { ...FLAT, at: p.overhead } }, feet: [p.floor.chestUp(p.leg(0.118)), ...thighUp(arm), p.floor.raised(`${otherOf(arm)}Foot`, p.legs({ y: 0.161, z: 0.376 }))] };
        return [{ ...low, name: `bottom${n}`, arrives: 1.4 }, { ...low, name: `held${n}`, arrives: 0.3 }, { ...ready, name: `top${n}`, arrives: 1 }, { ...ready, name: `rest${n}`, arrives: 0.5 }];
      }),
    ],
    contacts: [...down.contacts, ...BACK_PARTS.map((part) => down.on(part, null)), ...FEET.map((part) => down.on(part, "supine"))], balanced: down.balanced,
  };
}

/** On the front the straight arms and legs rise together while the trunk stays down: `top<n>`, `held<n>` and `bottom<n>`. */
function superman(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.prone();
  // The ground is ahead of the chest.
  const flown = (ahead: number, y: number): IPose => ({
    ...p.floor.flat(), arms: OVER, hands: p.both({ ...p.reach(0.259, 1.31, ahead), fingers: HEADINGS.up, palm: HEADINGS.ahead }, FINGERS.flat), feet: [p.floor.chestUp(p.leg(0.129)), ...SIDES.map((side) => p.floor.raised(`${side}Foot`, p.legs({ y, z: -0.925 })))],
  });
  const [low, high]: readonly [IPose, IPose] = [flown(0.103, 0.108), flown(-0.155, 0.258)];
  return {
    positions: [...down.positions, { ...low, name: "long", arrives: 1.2 }, ...p.times(2).flatMap((n) => [{ ...high, name: `top${n}`, arrives: 1 }, { ...high, name: `held${n}`, arrives: 0.5 }, { ...low, name: `bottom${n}`, arrives: 1.4 }])],
    contacts: [...down.contacts, ...FRONTS.map((part) => down.on(part, null)), ...SIDES.map((side) => down.on(`${side}ToePads`, "prone"))], balanced: down.balanced,
  };
}

/** On the back with bent knees, some regions leave the ground for a pose and come back. */
function risen(p: IBody, [up, low]: readonly [string, string], pose: IPose, seconds: number, leaves: readonly string[]): IExerciseCourse {
  const down: floorWays.IWay = p.floor.supine();
  const times: readonly number[] = p.times(2);
  return {
    positions: [
      ...down.positions,
      ...times.flatMap((n) => [{ ...pose, name: `${up}${n}`, arrives: seconds }, { ...pose, name: `held${n}`, arrives: 0.25 }, { ...p.floor.lying(), name: `${low}${n}`, arrives: seconds }, { ...p.floor.lying(), name: `rest${n}`, arrives: 0.25 }]),
    ],
    contacts: [
      ...down.contacts, ...[...BACK_PARTS, ...FEET].map((part) => down.on(part, leaves.includes(part) ? "supine" : null)),
      ...leaves.flatMap((part) => times.map((n) => p.floor.lain(part, { from: `${low}${n}`, to: n === times.length ? null : `rest${n}`, sets: `held${n}` }))),
    ],
    balanced: down.balanced,
  };
}

/** A way down whose bearings stay to the end. */
function onFloor(down: floorWays.IWay, bears: readonly string[], positions: readonly IExerciseCourse.IPosition[]): IExerciseCourse {
  return { positions: [...down.positions, ...positions], contacts: [...down.contacts, ...bears.map((part) => down.on(part, null))], balanced: down.balanced };
}

/** Both sides in each repetition, the one that does not work first, since the other one has just stepped. */
function turnsOf(p: IBody): readonly { readonly side: AutoMovieBodySide; readonly n: number; readonly name: string }[] {
  return p.times(2).flatMap((n) => [p.other, p.side].map((side) => ({ side, n, name: `${side}${n}` })));
}

/** An end that bears since the way down, and leaves and comes back with some of the ways. It leaves as the way before is over. */
function leaving<Way extends { readonly back: string }>(down: floorWays.IWay, part: string, lies: string, ways: readonly Way[], away: (way: Way) => boolean): readonly IContact[] {
  const own = ways.flatMap((way, index) => (away(way) ? [{ leaves: ways[index - 1]?.back ?? lies, back: way.back }] : []));
  return [down.on(part, own[0]?.leaves ?? null), ...own.map(({ back }, index) => ({ ...down.on(part, own[index + 1]?.leaves ?? null), from: back, sets: null }))];
}

const FREE: NonNullable<IExerciseCourse.IPosition["hands"]> = { left: {}, right: {} };
const FLAT: IExerciseCourse.IHand = { fingers: FINGERS.flat };
const FRONTS: readonly string[] = ["abdomen", "sternum"];

/** Degrees of straight arms over the head. */
const OVER = [170, 0] as const;

/** Legs behind the feet to the seat. */
const SEAT: number = -0.538;
