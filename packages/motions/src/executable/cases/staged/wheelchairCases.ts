import { AutoMovieArchetypeSeat, AutoMovieArchetypeWheelchair } from "@automovie/archetypes";
import { AutoMovieGeometryRotationOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieQuaternion, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { beat } from "../../../internal/whole-body/beat";
import { companyCase } from "./companyCase";
import { goesWay } from "./goesWay";
import { handHangs } from "./handHangs";
import { jointKept } from "./jointKept";
import { limbs } from "./limbs";
import { placeOnSeat } from "./placeOnSeat";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { rollsOn } from "./rollsOn";
import { thingStays } from "./thingStays";
import { withJoints } from "./withJoints";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Somebody in a wheelchair who pushes it along, turns it on the spot, sets both locks, and goes over
 * to a chair beside it and back.
 *
 * All places, degrees and seconds are chosen. The way of the chair is stated beside the hands.
 *
 * No statement turns the forks of the casters. Their wheels roll, so each fork follows behind its pin.
 */
export function wheelchairCases(): readonly IStagedCase[] {
  return [propelled(), turned(), locked(), transferred("out"), transferred("in")];
}

/** Three pushes a whole turn of the wheels apart. The hands go back below the rims. */
function propelled(): IStagedCase {
  const turn: number = 2 * Math.PI * WHEEL;
  const push: number = turn / 4;
  const mark = (seconds: number, z: number, speed: number): goesWay.IMark => ({ at: seconds, place: { x: 0, y: 0, z }, speed });
  return ridden("wheelchair-propel", {
    seconds: 6.6,
    does: () => [
      goesWay("chair", { type: "world" }, [
        mark(0, 0, 0), mark(1.1, 0, 0), mark(1.9, push, 1.1), mark(3.3, turn, 0.95), mark(3.76, turn + push, 1.1), mark(5.16, 2 * turn, 0.95), mark(5.62, 2 * turn + push, 1.1), mark(6.6, 2 * turn + push + 1, 0.95),
      ]),
      AutoMovieMotionPassage.course({
        id: "pushes", location: here(), from: BEGIN, balanced: [],
        beats: [
          beat("catch1", 0.8), beat("release1", 0.8), beat("low1", 0.7, below("release1")), beat("catch2", 0.7), beat("release2", 0.46), beat("low2", 0.7, below("release2")), beat("catch3", 0.7), beat("release3", 0.46),
          beat("rested", 0.7, { sets: "release3", named: SIDES.map((side) => ({ frame: onPart("a", `${side}Palm`), in: onPart("a"), place: limbs.arms({ x: side === "left" ? 0.293 : -0.293, y: 0.138, z: 0.483 }), spread: { distance: 0.04, angle: 40 } })) }),
        ],
        // A whole turn of the wheel later the same place of the rim comes under the hand.
        contacts: [1, 2, 3].flatMap((count) => SIDES.map((side) => rim(side, -30, { from: `catch${count}`, to: `release${count}`, sets: count === 1 ? "begin" : null }))),
      }),
      promised("the chair goes two turns of its wheels", here(), at("pushes/catch3"), { type: "distance", from: held(onPart("chair"), at("pushes/catch1")), to: onPart("chair"), along: AXES.ahead }, { least: 3.6, most: 4 }),
    ],
  });
}

/** The left hand stops its wheel, and the right one pushes the chair round it. */
function turned(): IStagedCase {
  const [begins, lasts]: readonly [number, number] = [1.1, 1.2];
  // The outer wheel goes a quarter of its own turn.
  const round: number = (Math.PI / 2) * (WHEEL / TRACK);
  const marks = [0, 0.25, 0.5, 0.75, 1].map((share): goesWay.IMark => {
    const angle: number = round * share * share * (3 - 2 * share);
    return {
      at: begins + share * lasts, ...(share === 0 || share === 1 ? { speed: 0 } : {}),
      place: { x: (TRACK / 2) * (1 - Math.cos(angle)), y: 0, z: (TRACK / 2) * Math.sin(angle) }, turned: turnedBy("y", (angle * 180) / Math.PI),
    };
  });
  return ridden("wheelchair-turn", {
    seconds: 3.4,
    does: () => [
      goesWay("chair", { type: "world" }, [{ at: 0, place: { x: 0, y: 0, z: 0 }, speed: 0 }, marks[0]!, ...marks.slice(1)]),
      AutoMovieMotionPassage.course({
        id: "turns", location: here(), from: BEGIN, balanced: [], beats: [beat("caught", begins - 0.3), beat("released", lasts)],
        contacts: [rim("left", 0, { from: "caught", to: null, sets: "begin" }), rim("right", -30, { from: "caught", to: "released", sets: "begin" })],
      }),
      propAct.passes("right hand rests", at("turns/released"), [propAct.comes(onPart("a", "rightPalm"), shifted(onPart("a"), { x: -0.17, y: 0.08, z: 0.28 }), 0.6)]),
      // It goes round the wheel that is held.
      promised("the held wheel stays", here(), at("turns/released"), { type: "distance", from: held(onPart("chair", "leftRim"), at("turns/caught")), to: onPart("chair", "leftRim") }, { most: 0.02 }),
    ],
  });
}

/** Both levers go ahead under the palms until the shoes are on the tyres. */
function locked(): IStagedCase {
  return ridden("wheelchair-locks", {
    seconds: 2.8, free: true,
    does: () => [
      thingStays("chair"),
      ...SIDES.flatMap((side) => [
        jointKept("chair", `${side}WheelLock`, 0, { until: at(`${side} locks/contact`) }),
        propAct.drives({
          id: `${side} locks`, from: BEGIN, joint: ["chair", `${side}WheelLock`], arrives: 0.8, values: [[22, 0.3]], lasts: 0.2,
          join: barGrip.join(side, { on: onPart("chair", `${side}WheelLockGrip`), radius: 0.012, turn: side === "left" ? 180 : 0 }),
        }),
        jointKept("chair", `${side}WheelLock`, 22, { from: at(`${side} locks/end`) }), propAct.home(at(`${side} locks/end`), side, 0.7),
      ]),
    ],
  });
}

/** Both feet go nearer to the other seat, both palms press, and the hips go over low. */
function transferred(way: "out" | "in"): IStagedCase {
  const [lead, other]: readonly [AutoMovieHumanSide, AutoMovieHumanSide] = way === "out" ? ["left", "right"] : ["right", "left"];
  const [leaves, comes] = way === "out" ? [CHAIR, DINING] : [DINING, CHAIR];
  /** Between both seats, where the feet stand for it. */
  const stands = (side: AutoMovieHumanSide): IAutoMovieFrameReference => ({ type: "projected", from: shifted({ type: "world" }, { x: side === "left" ? 0.38 : 0.16, y: 0.1, z: 0.64 }), onto: ["ground"] });
  const rests = (side: AutoMovieHumanSide, to: string): readonly IContact[] => FOOT_PARTS.map((part) => ({ a: onPart("ground", "top"), b: onPart("a", `${side}${part}`), hold: keptFrom(STAGE_START), from: "begin", to, sets: null }));
  const planted = (side: AutoMovieHumanSide, from: string): IContact => ({ a: stands(side), b: onPart("a", `${side}Sole`), hold: LEVEL, from, to: null, sets: null });
  const raised = (side: AutoMovieHumanSide): IAutoMovieMotionPlacing => ({ frame: onPart("a", `${side}Sole`), in: stands(side), place: { x: way === "out" ? -0.1 : 0.1, y: 0.05, z: 0 }, spread: { distance: 0.06, angle: 25 } });
  return companyCase(`wheelchair-transfer-${way}`, {
    seconds: 5.8, persons: [],
    things: (person) => [
      withJoints(chair(true), OPENED),
      placeModel({ declaration: AutoMovieArchetypeSeat.create({ location: here(), id: "dining", kind: "dining", mass: 5 }, 1), at: { x: 0.6, y: 0, z: 0.1 }, facing: -30, fixed: true }),
      placeOnSeat({ person, seat: leaves.seat, back: leaves.back, sole: leaves.height }),
    ],
    does: () => [
      ...OPENED.map(({ of, value }) => jointKept("chair", of, value)),
      AutoMovieMotionPassage.course({
        id: "goes over", location: here(), from: STAGE_START,
        balanced: [{ bodies: ["a"], from: "begin", to: null }],
        beats: [
          beat("leaned", 0.3), beat("leadOver", 0.3, { sets: "leaned", named: [raised(lead)] }), beat("leadStands", 0.3), beat("otherOver", 0.35, { named: [raised(other)] }), beat("otherStands", 0.3),
          beat("braced", 0.6), beat("lifted", 0.35),
          beat("across", 0.5, { sets: "lifted", named: [{ frame: onPart("a", "seat"), in: { type: "between", members: [{ frame: leaves.seat, weight: 1 }, { frame: comes.seat, weight: 1 }] }, place: { x: 0, y: 0.06, z: -0.1 }, spread: { distance: 0.05, angle: 25 } }] }),
          beat("landed", 0.5), beat("settled", 0.4),
        ],
        contacts: [
          { a: shifted(leaves.seat, { z: -leaves.back }), b: onPart("a", "seat"), hold: placeOnSeat.LEANS, from: "begin", to: "lifted", sets: null },
          { a: shifted(comes.seat, { z: -0.17 }), b: onPart("a", "seat"), hold: SEATED, from: "landed", to: null, sets: null },
          ...rests(lead, "leaned"), ...rests(other, "leadStands"),
          planted(lead, "leadStands"), planted(other, "otherStands"),
          // One palm goes ahead to the other seat, and one pushes off beside the hips.
          { a: shifted(comes.seat, { x: way === "out" ? 0.12 : -0.12, z: -0.1 }), b: onPart("a", `${lead}Palm`), hold: propAct.nearly(45), from: "braced", to: "settled", sets: "leadStands" },
          { a: shifted(leaves.seat, { x: way === "out" ? -0.15 : 0.15, z: -0.08 }), b: onPart("a", `${other}Palm`), hold: propAct.nearly(45), from: "braced", to: "landed", sets: "leadStands" },
        ],
      }),
      propAct.passes("hands hang", at("goes over/settled"), [handHangs("left"), handHangs("right", 0)]),
      promised("the hips have gone over", here(), at("goes over/landed"), { type: "distance", from: held(onPart("a"), at("goes over/lifted")), to: onPart("a"), along: way === "out" ? AXES.left : AXES.right }, { least: 0.35 }),
    ],
  });
}

/** Somebody sits in the chair with both soles on its plates. The hands stay cupped for the rims unless they are `free`. */
function ridden(name: string, { seconds, free = false, does }: { readonly seconds: number; readonly free?: boolean; readonly does: () => readonly IAutoMovieStagingStatement[] }): IStagedCase {
  return companyCase(name, {
    seconds, persons: [], things: (person) => [chair(false), placeOnSeat({ person, seat: CHAIR.seat, back: CHAIR.back, sole: 0.4, ahead: 20 })],
    does: () => [
      sits(), ...rollsOn("chair", ["leftSpin", "rightSpin", "leftCasterSpin", "rightCasterSpin"]),
      ...(free ? [] : SIDES.map((side) => propAct.shapes(`${side} closes`, STAGE_START, side, FINGERS.cupped, 0.6, null))), ...does(),
    ],
  });
}

function sits(): IAutoMovieStagingGroup {
  return AutoMovieMotionContact.bear({
    id: "a sits", location: here(), from: STAGE_START, lasts: null, balanced: [], pose: UNSTATED,
    ends: [
      { a: CHAIR.seat, b: onPart("a", "seat"), hold: placeOnSeat.LEANS }, ...placeOnSeat.soles({ left: onPart("chair", "leftFootplate#contact"), right: onPart("chair", "rightFootplate#contact") }),
    ],
  });
}

/** A palm on a rim, so many degrees ahead of its highest place when the chair stands as at the begin. The place turns with the wheel. */
function rim(side: AutoMovieHumanSide, degrees: number, span: Parameters<typeof barGrip.touch>[2]): IContact {
  // The rim of the left wheel has its +Z down and that of the right one up.
  const about: number = side === "left" ? 90 - degrees : degrees - 90;
  const on: IAutoMovieFrameReference = shifted(shifted(onPart("chair", `${side}Rim`), undefined, turnedBy("y", about)), { x: AutoMovieArchetypeWheelchair.RIM / 2 }, OUTWARD);
  return barGrip.touch(side, { on, radius: 0.0095, turn: 180, hold: "firm" }, span);
}

/** Both palms below the rims on their way back, beside the wheels. */
function below(sets: string): NonNullable<Parameters<typeof beat>[2]> {
  return {
    sets, named: SIDES.map((side) => ({ frame: onPart("a", `${side}Palm`), in: onPart("chair"), place: { x: side === "left" ? 0.36 : -0.36, y: 0.45, z: 0.02 }, spread: { distance: 0.06, angle: 60 } })),
  };
}

/** The chair. Without its left armrest and its plates it is left and gained from the side. */
function chair(fixed: boolean): IPlacedModel {
  return placeModel({
    declaration: AutoMovieArchetypeWheelchair.create({ location: here(), id: "chair", kind: "selfPropelled", model: "ergo3-410-7", wheelLocks: true, swingAwayFootplates: true, removableArmrests: true }, 1), at: { x: 0, y: 0, z: 0 }, fixed,
  });
}

const BEGIN = at(STAGE_START.id, 0.3);
const OPENED = [{ of: "leftArmRelease", value: 0.1 }, { of: "footplateHingeLeft", value: 90 }, { of: "footplateHingeRight", value: 90 }] as const;
/** Radius of the wheels, and the metres between both tyres. */
const WHEEL: number = 0.305;
const TRACK: number = 0.565;
/** Site of each seat, how far behind its front edge somebody sits, and its height. The cushion of the chair falls to the rear. */
const CHAIR = { seat: shifted(onPart("chair", "seat"), { y: -0.02 }), back: 0.2, height: 0.465 } as const;
const DINING = { seat: onPart("dining", "seat"), back: 0.17, height: 0.445 } as const;
const SEATED: IAutoMovieDirections = { x: bounded(0.08), y: ZERO, z: bounded(0.08), turnX: { type: "open" }, turnY: { type: "open" }, turnZ: bounded(15) };
const LEVEL: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(15), turnY: bounded(20), turnZ: bounded(10) };
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
/** Its +Y looks out of the hoop and its +X runs along it. */
const OUTWARD: IAutoMovieQuaternion = AutoMovieGeometryRotationOperations.aimPlane(AXES.ahead, AXES.up, AXES.up, X, 0);
