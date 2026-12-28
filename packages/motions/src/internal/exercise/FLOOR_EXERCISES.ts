import type { AutoMovieBodySide } from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { IShown } from "../expression/IShown";
import { OPEN } from "../statement/OPEN";
import { OPEN_TURNS } from "../statement/OPEN_TURNS";
import { ZERO } from "../statement/ZERO";
import { facing } from "../statement/facing";
import { shifted } from "../statement/shifted";
import { BACK_PARTS } from "../whole-body/BACK_PARTS";
import { FEET } from "../whole-body/FEET";
import { FINGERS } from "../whole-body/FINGERS";
import { HANGING } from "../whole-body/HANGING";
import { HEADINGS } from "../whole-body/HEADINGS";
import { SIDES } from "../whole-body/SIDES";
import type { floorWays } from "../whole-body/floorWays";
import { limbsBent } from "../whole-body/limbsBent";
import { otherOf } from "../whole-body/otherOf";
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
 * All degrees and seconds are chosen, and so are the places of hands and feet. How high the body is
 * follows from what bears it. Two repetitions are usual. Where the sides take turns, a position has
 * the name of the side with the number of the repetition.
 */
export const FLOOR_EXERCISES = {
  pushUp: (p) => pushUp(p, {}),
  widePushUp: (p) => pushUp(p, { palms: (side, span) => p.floor.palm(side, p.legs({ x: 0.387, z: 0.538 }), span) }),
  // The hips stay high, and the head goes down between the hands.
  pikePushUp: (p) => pushUp(p, { back: p.leg(-0.481) }, { hip: 120, knee: 0 }),
  sidePlank, sunSalutation,
  // One line from the head to the heels, which stays for two seconds.
  plank: (p) => {
    const down: floorWays.IWay = p.floor.plank();
    return { goes: { ...down, positions: [...down.positions, { ...p.floor.front(), name: "held", arrives: 2 }] }, rests: p.down(down, ["leftPalm", "rightPalm", "leftToePads", "rightToePads"]) };
  },
  mountainClimber,
  // The shoulders curl off the ground while the lower back stays.
  crunch: (p) => risen(p, ["curl", "lower"], { ...p.floor.lying(), leans: -65, arms: [70, 5] }, 0.6, ["upperBack", "headBack"], ["upperBack", "headBack"]),
  // The trunk comes up toward the knees.
  sitUp: (p) => risen(p, ["up", "down"], { ...p.floor.lying(), leans: 0, arms: [70, 5] }, 1, ["lowerBack", "upperBack", "headBack"], ["upperBack", "headBack"]),
  bicycleCrunch, lyingLegRaise,
  // The hips go up into one line with the thighs over feet and shoulders that stay.
  gluteBridge: (p) => risen(p, ["bridge", "lower"], { hips: null, bends: limbsBent({ hip: 0 }), arms: HANGING }, 0.7, ["seat", "lowerBack"], []),
  russianTwist, birdDog, forearmPlank, hollowHold, deadBug, superman,
} as const satisfies Record<string, (p: IBody) => IExerciseCourse>;

/** From the front support the body turns over the hand that works, the other hand points up, and it stays so for two seconds. */
function sidePlank(p: IBody): IExerciseCourse {
  const { side, other } = p;
  const down: floorWays.IWay = p.floor.plank();
  /** The shoulder a straight arm over its palm. */
  const over = shifted(facing(p.part(`${side}Palm`)), { y: p.arm(1) });
  const pose: IPose = {
    hips: null, arms: HANGING, hands: { [side]: {}, [other]: { fingers: FINGERS.flat, arm: [0, 0, 90, -80] } }, bends: limbsBent({ hip: 0, knee: 0 }),
    // The other shoulder stands over that one, as far as both are apart.
    feet: [{ frame: p.part(`${side}UpperArm`), in: over, place: { x: 0, y: 0, z: 0 }, spread: p.spreads.chest }, { frame: p.part(`${other}UpperArm`), in: over, place: { x: 0, y: p.shoulders, z: 0 }, spread: p.spreads.chest }],
  };
  return { goes: {
    positions: [...down.positions, { ...pose, name: "sided", arrives: 0.7 }, { ...pose, name: "held", arrives: 2 }],
    contacts: [
      ...down.contacts, down.on(`${side}Palm`, null), ...[`${other}Palm`, `${other}ToePads`, `${side}ToePads`].map((
        part,
      ) => down.on(part, "plank")),
      // The lower foot rolls onto its edge.
      { ...down.on(`${side}ToePads`, null), from: "plank", hold: { x: ZERO, y: ZERO, z: ZERO, ...OPEN_TURNS } },
    ],
    balanced: [...down.balanced, { from: "sided", to: null }],
  } };
}

/** Hands up, fold, front support, down, chest up, hips up, feet back to the hands, and up again, once. */
function sunSalutation(p: IBody): IExerciseCourse {
  const { side, other } = p;
  const down: floorWays.IWay = p.floor.plank();
  const reach: IPose = {
    hips: {},
    arms: HANGING,
    hands: p.armed([170, 5], FINGERS.flat),
  };
  const borne = (bends: IShown, leans?: number): IPose => ({
    hips: null,
    arms: HANGING,
    hands: FLATS,
    bends,
    ...(leans === undefined ? {} : { leans }),
  });
  const between: IPose = borne(limbsBent({ elbow: STRAIGHT }));
  const step = (foot: AutoMovieBodySide): IPose => ({
    ...between,
    feet: [p.footRaised(foot, p.legs({ y: 0.108, z: -0.46 }))],
  });
  return {
    goes: {
      positions: [
        { ...reach, name: "raised", arrives: 0.6 },
        ...down.positions.map((position) => ({ ...position, hands: FLATS })),
        {
          ...borne(limbsBent({ hip: 0, knee: 0, elbow: 90 })),
          name: "lowered",
          arrives: 0.6,
        },
        {
          ...borne(limbsBent({ knee: 0, elbow: STRAIGHT }), 40),
          name: "upward",
          arrives: 0.6,
        },
        {
          ...borne(limbsBent({ hip: 95, knee: 0, elbow: STRAIGHT })),
          name: "downward",
          arrives: 0.8,
        },
        { ...step(side), name: "firstIn", arrives: 0.3 },
        { ...between, name: "firstBy", arrives: 0.3 },
        { ...step(other), name: "secondIn", arrives: 0.3 },
        {
          ...borne({ ...limbsBent({ hip: 115, knee: 40 }), "spine.flexion": 30, "chest.flexion": 20 }),
          name: "folded",
          arrives: 0.4,
        },
        { ...reach, name: "reached", arrives: 0.8 },
        { name: "rest", arrives: 0.6, ...STANDS },
      ],
      contacts: [
        ...down.contacts,
        ...SIDES.map((hand) => down.on(`${hand}Palm`, "folded")),
        down.on(`${side}ToePads`, "downward"),
        down.on(`${other}ToePads`, "firstBy"),
        p.footing(
          `${side}ToePads`,
          {},
          { from: "firstBy", to: null, sets: null },
        ),
        p.footing(
          `${side}Heel`,
          {},
          { from: "folded", to: null, sets: "firstBy" },
        ),
        ...p.stands(other, "folded", null),
      ],
      balanced: [...down.balanced, { from: "folded", to: null }],
    },
  };
}

/** In the front support one knee after the other is drawn toward the chest, and is back at `<side>Back<n>`. */
function mountainClimber(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.plank();
  const top: IPose = p.floor.front();
  return {
    goes: down,
    rests: p.down(
      down,
      SIDES.flatMap((side) => [`${side}Palm`, `${side}ToePads`]),
    ),
    set: p.set(p.same(2), () => ({
      positions: [p.other, p.side].flatMap((side) => [
        {
          ...top,
          bends: { ...top.bends, ...limbsBent({ hip: 100, knee: 110 }, [side]) },
          name: side,
          arrives: 0.5,
        },
        { ...top, name: `${side}Back`, arrives: 0.5 },
      ]),
      lifts: [
        { part: `${p.other}ToePads`, leaves: "begin", comes: `${p.other}Back` },
        {
          part: `${p.side}ToePads`,
          leaves: `${p.other}Back`,
          comes: `${p.side}Back`,
        },
      ],
    })),
  };
}

/** The shoulders to the knee of the other side while the other leg goes out, with both feet in the air. */
function bicycleCrunch(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.supine();
  // A hand that holds the head from behind.
  const hands = p.both({
    from: "head",
    ...p.reach(0.138, 0.138, -0.172),
    fingers: { x: -0.8, y: 0.6, z: 0 },
    palm: HEADINGS.ahead,
  });
  return {
    goes: until(down, "supine", ["upperBack", "headBack", ...FEET]),
    rests: p.down(down, ["seat", "lowerBack"]),
    set: p.set(p.same(2), () => ({
      positions: [p.other, p.side].map((side) => ({
        ...p.floor.lying(),
        leans: -65,
        hands,
        name: side,
        arrives: 0.8,
        bends: {
          ...TWISTED[side],
          ...limbsBent({ hip: 80, knee: 100 }, [side]),
          ...limbsBent({ hip: 15, knee: 5 }, [otherOf(side)]),
        },
      })),
    })),
  };
}

/** Both straight legs go up until they stand square to the ground, and come down to a hand over it. */
function lyingLegRaise(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.supine();
  const legs = (hip: number): IPose => ({
    ...p.floor.lying(),
    bends: limbsBent({ hip, knee: 0 }),
  });
  const [low, high]: readonly [IPose, IPose] = [legs(5), legs(90)];
  return {
    goes: until(down, "supine", FEET, [
      { ...low, name: "straight", arrives: 0.8 },
    ]),
    rests: p.down(down, BACK_PARTS),
    set: p.set(p.same(2), () => ({
      positions: [
        { ...high, name: "raise", arrives: 1 },
        { ...high, name: "held", arrives: 0.3 },
        { ...low, name: "lower", arrives: 1.2 },
      ],
    })),
  };
}

/** The trunk leans back on the seat and turns to one side and the other over still hips. */
function russianTwist(p: IBody): IExerciseCourse {
  const hands = p.both({
    ...p.reach(0.069, 0, 0.603),
    fingers: HEADINGS.ahead,
    palm: HEADINGS.inward,
  });
  const down: floorWays.IWay = p.floor.seated();
  return {
    goes: down,
    rests: p.down(down, ["seat", ...FEET]),
    set: p.set(p.same(2), () => ({
      positions: [p.other, p.side].map((side) => ({
        ...p.floor.sitting(),
        leans: -30,
        bends: TWISTED[side],
        hands,
        name: side,
        arrives: 0.7,
      })),
    })),
  };
}

/** On hands and knees one hand reaches ahead while the foot of the other side reaches back: `<hand>Out<n>`, `<hand>Held<n>` and `<hand>Back<n>`. */
function birdDog(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.fours();
  const rests: IPose = { ...p.floor.allFours(), hands: FLATS };
  /** What bears no more while a hand and the foot of the other side are out. */
  const off = (hand: AutoMovieBodySide, leaves: string) => [`${hand}Palm`, `${otherOf(hand)}Knee`, `${otherOf(hand)}ToePads`].map(
    (part) => ({ part, leaves, comes: `${hand}Back` }),
  );
  return {
    goes: { ...down, balanced: [...down.balanced, { from: "fours", to: null }] },
    rests: p.down(
      down,
      SIDES.flatMap((side) => [`${side}Palm`, `${side}Knee`, `${side}ToePads`]),
      // The trailing knee leaves at fours. Its first planted mark is the return of the leading hand.
      { [`${p.other}Knee`]: `${p.side}Back` },
    ),
    set: p.set(p.same(2), () => ({
      positions: [p.side, p.other].flatMap(
        (hand): readonly IExerciseCourse.IRepeated[] => {
          const pose: IPose = {
            ...rests,
            hands: { ...FLATS, [hand]: { ...FLAT, arm: OVER } },
            bends: {
              ...rests.bends,
              ...limbsBent({ hip: 0, knee: 0 }, [otherOf(hand)]),
              ...limbsBent({ elbow: OVER[1] }, [hand]),
            },
          };
          return [
            { ...pose, name: `${hand}Out`, arrives: 0.8 },
            { ...pose, name: `${hand}Held`, arrives: 0.4 },
            { ...rests, name: `${hand}Back`, arrives: 0.8 },
          ];
        },
      ),
      lifts: [...off(p.side, "begin"), ...off(p.other, `${p.side}Back`)],
    })),
  };
}

/** From the front the elbows come under the shoulders, and one line from head to heels rests on forearms and toes for two and a half seconds, once: `props`, `raised`, `held` and `lies`. */
function forearmPlank(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.prone();
  const hands = FLATS;
  const span = { from: "props", to: "lies", sets: "prone" } as const;
  const pose: IPose = {
    hips: null,
    arms: HANGING,
    hands,
    bends: limbsBent({ hip: 0, knee: 0 }),
  };
  return { goes: {
    positions: [
      ...down.positions, { hips: null, leans: 75, arms: HANGING, hands, name: "props", arrives: 1 },
      { ...pose, name: "raised", arrives: 0.8 }, { ...pose, name: "held", arrives: 2.5 }, { ...p.floor.flat(), hands, name: "lies", arrives: 1 },
    ],
    contacts: [
      ...down.contacts, ...FRONTS.flatMap((part) => [down.on(part, "props"), p.floor.lain(part, { from: "lies", to: null, sets: "held" })]),
      ...SIDES.flatMap((side): readonly IContact[] => {
        const palm: IContact = p.floor.palm(side, p.legs({ x: 0.194 }), span);
        return [
          // The palm is as far ahead of the elbow as the forearm is long.
          down.on(`${side}ToePads`, null), { ...palm, hold: { ...palm.hold, z: OPEN } },
          { a: shifted(p.ground, p.legs({ x: p.aside(side, 0.214), z: 0.599 })), b: p.part(`${side}Elbow`), hold: { x: ZERO, y: ZERO, z: ZERO, ...OPEN_TURNS }, ...span },
          // The whole forearm lies there.
          { a: p.ground, b: p.part(`${side}Forearm`), hold: { ...OPEN_TURNS, x: OPEN, y: ZERO, z: OPEN }, ...span },
        ];
      }),
    ],
    balanced: down.balanced,
  } };
}

/** On the back alone the straight arms, the shoulders and the straight legs come off the ground and stay so, once: `hollow`, `held` and `lies`. */
function hollowHold(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.supine();
  const pose: IPose = {
    ...p.floor.lying(),
    leans: -75,
    hands: p.armed(OVER, FINGERS.flat),
    bends: limbsBent({ hip: 15, knee: 0 }),
  };
  return {
    goes: {
      positions: [
        ...down.positions,
        { ...pose, name: "hollow", arrives: 1.2 },
        { ...pose, name: "held", arrives: 2.5 },
        { ...p.floor.lying(), name: "lies", arrives: 1.2 },
      ],
      contacts: [
        ...down.contacts,
        down.on("seat", null),
        down.on("lowerBack", null),
        ...FEET.map((part) => down.on(part, "supine")),
        ...["upperBack", "headBack", "leftHeel", "rightHeel"].map((part) => p.floor.lain(part, { from: "lies", to: null, sets: "held" })),
      ],
      balanced: down.balanced,
    },
  };
}

/** On the back with arms and thighs upright, one arm and the leg of the other side go down until they are just off the ground, and then the other two: `bottom<n>`, `held<n>`, `top<n>` and `rest<n>`. */
function deadBug(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.supine();
  const hands = p.armed([90, 0], FINGERS.flat);
  const ready: IPose = {
    ...p.floor.lying(),
    hands,
    bends: limbsBent({ hip: 90, knee: 90 }),
  };
  return {
    goes: until(down, "supine", FEET, [
      { ...ready, name: "ready", arrives: 1.2 },
    ]),
    rests: p.down(down, BACK_PARTS),
    set: p.set(p.pairs(1), (arm) => {
      const low: IPose = {
        ...ready,
        hands: { ...hands, [arm]: { ...FLAT, arm: OVER } },
        bends: {
          ...ready.bends,
          ...limbsBent({ hip: 8, knee: 0 }, [otherOf(arm)]),
        },
      };
      return {
        positions: [
          { ...low, name: "bottom", arrives: 1.4 },
          { ...low, name: "held", arrives: 0.3 },
          { ...ready, name: "top", arrives: 1 },
          { ...ready, name: "rest", arrives: 0.5 },
        ],
      };
    }),
  };
}

/** On the front the straight arms and legs rise together while the trunk stays down: `top<n>`, `held<n>` and `bottom<n>`. */
function superman(p: IBody): IExerciseCourse {
  const down: floorWays.IWay = p.floor.prone();
  const flown = (shoulder: number, hip: number): IPose => ({
    ...p.floor.flat(),
    hands: p.armed([shoulder, 0], FINGERS.flat),
    bends: limbsBent({ hip, knee: 0 }),
  });
  const [low, high]: readonly [IPose, IPose] = [flown(165, 0), flown(180, -12)];
  return {
    goes: until(
      down,
      "prone",
      SIDES.map((side) => `${side}ToePads`),
      [{ ...low, name: "long", arrives: 1.2 }],
    ),
    rests: p.down(down, FRONTS),
    set: p.set(p.same(2), () => ({
      positions: [
        { ...high, name: "top", arrives: 1 },
        { ...high, name: "held", arrives: 0.5 },
        { ...low, name: "bottom", arrives: 1.4 },
      ],
    })),
  };
}

/** On the back with bent knees, some regions leave the ground for a pose and come back. */
function risen(
  p: IBody,
  [up, low]: readonly [string, string],
  pose: IPose,
  seconds: number,
  leaves: readonly string[],
  placedOnReturn: readonly string[],
): IExerciseCourse {
  const down: floorWays.IWay = p.floor.supine();
  return {
    goes: down,
    rests: p.down(down, [...BACK_PARTS, ...FEET], Object.fromEntries(placedOnReturn.map((part) => [part, low]))),
    set: p.set(p.same(2), () => ({
      positions: [
        { ...pose, name: up, arrives: seconds },
        { ...pose, name: "held", arrives: 0.25 },
        { ...p.floor.lying(), name: low, arrives: seconds },
        { ...p.floor.lying(), name: "rest", arrives: 0.25 },
      ],
      lifts: leaves.map((part) => ({
        part,
        leaves: "begin",
        comes: low,
        sets: "held",
      })),
    })),
  };
}

/** A way down after which some parts come up for good, and what follows it before the first repetition. */
function until(
  down: floorWays.IWay,
  end: string,
  parts: readonly string[],
  follows: readonly IExerciseCourse.IPosition[] = [],
): IExerciseCourse.IWay {
  return {
    ...down,
    positions: [...down.positions, ...follows],
    contacts: [...down.contacts, ...parts.map((part) => down.on(part, end))],
  };
}

/** The chest turned to a side over the hips, by degrees that the spine shares. */
const TWISTED: Readonly<Record<AutoMovieBodySide, IShown>> = {
  left: { "spine.twist": 20, "chest.twist": 15 },
  right: { "spine.twist": -20, "chest.twist": -15 },
};

const FLAT: IExerciseCourse.IHand = { fingers: FINGERS.flat };
const FLATS: NonNullable<IExerciseCourse.IPosition["hands"]> = {
  left: FLAT,
  right: FLAT,
};
const FRONTS: readonly string[] = ["abdomen", "sternum"];

/** Degrees of straight arms over the head. */
const OVER = [170, 0] as const;

/** Degrees of the elbow of a straight arm that bears. */
const STRAIGHT: number = 5;
