import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingBound, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { gone } from "../../../internal/statement/gone";
import { held } from "../../../internal/statement/held";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { here } from "../../../internal/test/here";
import { LEVEL } from "../../../internal/statement/LEVEL";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { AXES } from "./AXES";
import { FOURS } from "./FOURS";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footing } from "./footing";
import { goesOn } from "./goesOn";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { rollWay } from "./rollWay";
import { setCase } from "./setCase";
import { spansTime } from "./spansTime";
import { tumbleWay } from "./tumbleWay";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Gaits on hands and knees or on hands and feet, each after its way down to the ground.
 *
 * All lengths and seconds are chosen.
 */
export function floorGaitCases(): readonly IStagedCase[] {
  return [crawls(), bearCrawls(), inchworm(), crabWalks()];
}

/** The level ground in the axes that the body had as it stood. Hands, knees and toes are counted in them, so all go on together from pass to pass. */
const STOOD: IAutoMovieFrameReference = held(gone.axes(onPart("a")), STAGE_START);

/** Legs of a stride. */
const STRIDE: number = 0.376;

/** Metres by which an end is over the ground, and seconds of a pass. */
const LIFT: number = 0.04;
const PERIOD: number = 1.2;

/** One hand and the opposite knee go while the other two bear. */
function crawls(): IStagedCase {
  const down: floorWay.IWay = floorWay.fours();
  const bearers: readonly ILimb[] = SIDES.flatMap((side): readonly ILimb[] => [
    { id: `${side} hand`, phase: side === "left" ? 0 : 0.5, stands: (z) => [floorWay.palm(side, limbs.legs({ x: 0.194, z: 0.538 + z }), SPAN, STOOD)] },
    { id: `${side} knee`, phase: side === "left" ? 0.5 : 0, stands: (z) => [floorWay.knee(side, limbs.leg(0.022 + z), SPAN, STOOD), { ...floorWay.tucked(side, limbs.leg(-0.527 + z), SPAN) }] },
  ]);
  return goes("floor-crawl", down, FOURS, {
    from: "fours", count: 3, bearers, hips: [[0, 0.527, 0.022], [1, 0.527, 0.022 + STRIDE]], also: [rollWay.faces("down", ["crawls/begin", "crawls/end"]), covers("crawls", 3 * STRIDE), ...swings("crawls", 3, [["leftPalm", "rightKnee"], ["rightPalm", "leftKnee"]])],
  });
}

/** The same on hands and feet, with both knees off the ground. */
function bearCrawls(): IStagedCase {
  const back: number = -0.667;
  const down: floorWay.IWay = floorWay.plank({ back: limbs.leg(back), pose: { hips: limbs.legs({ y: -0.43, z: -0.054 }), chest: limbs.legs({ z: 0.258 }), arms: HANGING, hands: onSides.FREE } });
  return goes("floor-bear-crawl", down, FEET, {
    from: "plank", count: 2, bearers: onHandsAndFeet(back, (side, hand) => ((side === "left") === hand ? 0 : 0.5)), hips: [[0, 0.57, -0.054], [1, 0.57, -0.054 + STRIDE]],
    also: [rollWay.faces("down", ["crawls/begin", "crawls/end"]), covers("crawls", 2 * STRIDE), ...kneesClear("crawls/end"), ...swings("crawls", 2, [["leftPalm", "rightSole"], ["rightPalm", "leftSole"]])],
  });
}

/** Both hands go out while the feet stand, both feet come in to them, and the body stands up at the end. */
function inchworm(): IStagedCase {
  const [back, count] = [-0.215, 2] as const;
  const [y, z] = [0.914, 0] as const;
  const folded = { hips: limbs.legs({ y: y - 1, z }), chest: limbs.legs({ z: z + 0.29 }), arms: HANGING, hands: onSides.FREE } as const;
  const down: floorWay.IWay = floorWay.plank({ back: limbs.leg(back), lift: limbs.leg(0.054), passes: folded, pose: folded });
  const lands: number = back + count * STRIDE;
  return goes("floor-inchworm", down, FEET, {
    from: "plank", count, bearers: onHandsAndFeet(back, (_, hand) => (hand ? 0 : 0.5)), leaves: "Palm", hips: [[0, y, z], [0.5, 0.806, 0.323], [1, y, STRIDE]], then: 1.6,
    also: [
      AutoMovieMotionPassage.course({
        id: "rises", location: here(), from: at("crawls/end"), balanced: [{ bodies: ["a"], from: "stood", to: null }],
        beats: [beat("stood", 1.2, { root: tumbleWay.hipsAt({ x: 0, z: limbs.leg(lands) }, limbs.leg(1)), named: [floorWay.raised("chest", limbs.legs({ x: 0, z: lands }))], sets: "begin" }), beat("kept", 0.4)],
        contacts: SIDES.map((side) => footing(`${side}Heel`, limbs.legs({ z: lands }), { from: "stood", to: null, sets: "begin" })),
      }),
      covers("crawls", count * STRIDE), ...kneesClear("crawls/end"), ...swings("crawls", count, [["leftPalm", "rightPalm"], ["leftSole", "rightSole"]]), bodySeen.leans("hips", "neck", AXES.up, "rises/stood", { most: 15 }),
    ],
  });
}

/** From the seat the hips come up between both hands behind and both feet ahead, and one hand goes back with the opposite foot. */
function crabWalks(): IStagedCase {
  const sat: floorWay.IWay = floorWay.seated();
  const palms: number = -0.806;
  const pose = { hips: limbs.legs({ y: -0.538, z: -0.452 }), chest: limbs.legs({ z: -0.71 }), arms: HANGING, hands: onSides.FREE } as const;
  const down: Pick<floorWay.IWay, "positions" | "contacts" | "balanced"> = {
    positions: [...sat.positions, { ...pose, name: "lifted", arrives: 0.6 }], balanced: sat.balanced,
    contacts: [
      sat.on("seat", "seated"), ...SIDES.flatMap((side) => [
        footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), sat.on(`${side}Heel`, "lifted"), sat.on(`${side}ToePads`, "lifted"), floorWay.palm(side, limbs.legs({ x: 0.237, z: palms }), { from: "props", to: "lifted", sets: "crouches" }),
      ]),
    ].filter(spansTime),
  };
  const bearers: readonly ILimb[] = SIDES.flatMap((side): readonly ILimb[] => [
    { id: `${side} hand`, phase: side === "left" ? 0 : 0.5, stands: (z) => [floorWay.palm(side, limbs.legs({ x: 0.237, z: palms + z }), SPAN, STOOD)] },
    { id: `${side} foot`, phase: side === "left" ? 0.5 : 0, stands: (z) => FOOT_PARTS.map((part) => footing(`${side}${part}`, limbs.legs({ z }), SPAN)) },
  ]);
  return goes("floor-crab-walk", { ...sat, ...down }, [], {
    from: "lifted", count: 1, stride: -STRIDE, bearers, hips: [[0, 0.462, -0.452], [1, 0.462, -0.452 - STRIDE]],
    also: [
      rollWay.faces("up", ["crawls/begin", "crawls/end"]), covers("crawls", -STRIDE), bodySeen.past("seat", GROUND_TOP, AXES.up, ["crawls/begin", "crawls/end"], { least: limbs.leg(0.054) }),
      ...swings("crawls", 1, [["leftPalm", "rightSole"], ["rightPalm", "leftSole"]]),
    ],
  });
}

/** A limb that bears the body, some legs ahead of where it stood as the gait began. */
interface ILimb {
  readonly id: string;

  /** Share of a pass by which it goes later. */
  readonly phase: 0 | 0.5;
  readonly stands: (ahead: number) => readonly IContact[];
}

/** A gait after a way down. */
interface IGait {
  /** The position in which the way down ends. */
  readonly from: string;
  readonly count: number;
  readonly stride?: number;
  readonly bearers: readonly ILimb[];

  /** End of the parts that leave the ground with the last pass. */
  readonly leaves?: string;

  /** Share of a pass, legs from the ground up to the hips and how many they are ahead then. The first and the last one are a stride apart. */
  readonly hips: readonly (readonly [share: number, up: number, ahead: number])[];

  /** Seconds that follow. */
  readonly then?: number;
  readonly also: readonly IAutoMovieStagingStatement[];
}

/** The way down, and the passes of the act `crawls`. */
function goes(name: string, down: floorWay.IWay, ends: readonly string[], gait: IGait): IStagedCase {
  const contacts = [...down.contacts, ...ends.map((part) => down.on(part, gait.from)).filter(spansTime)];
  const shown: IStagedCase = setCase(name, { positions: down.positions, contacts, balanced: down.balanced });
  return goesOn(name, shown, { seconds: (gait.count + 0.5) * PERIOD + (gait.then ?? 0), does: () => [passes(gait), ...gait.also] });
}

/** Every limb swings for one half of a pass and bears for the other one. */
function passes({ from, count, stride = STRIDE, bearers, leaves, hips }: IGait): IAutoMovieStagingGroup {
  const half: number = PERIOD / 2;
  const joins = (contacts: readonly IContact[]): readonly IAutoMovieMotionJoin[] => contacts.map(({ a, b, hold }) => ({ a, b, ...(hold === undefined ? {} : { hold }) }));
  const beside = ({ stands }: ILimb, ahead: number, begin: IAutoMovieInstantReference, end: IAutoMovieInstantReference | null): readonly AutoMovieMotionPassage.IContact[] =>
    joins(stands(ahead)).map((join) => ({ ...join, from: begin, to: end }));
  const [first, ...others] = bearers.map((limb): AutoMovieMotionPassage.ISteps.IEnd => {
    const [stand, ...further] = joins(limb.stands(stride)).map((join): AutoMovieMotionPassage.ISteps.IStand => ({ ...join, from: 0.5, to: 1, begin: { over: 0, clear: LIFT }, end: { over: 0, clear: LIFT } }));
    return { id: limb.id, phase: limb.phase, hangs: false, limb: null, contacts: [stand!, ...further] };
  });
  return AutoMovieMotionPassage.steps({
    id: "crawls", location: here(), from: at(`set/${from}`), ends: [first!, ...others], period: { least: PERIOD, most: PERIOD }, count, balanced: [],
    shift: { in: gone.axes(onPart("a")), by: { position: ORIGIN, rotation: LEVEL }, shift: limbs.legs({ z: stride }) },
    beside: bearers.flatMap((limb) => [
      ...beside(limb, 0, at("crawls/begin"), at("crawls/begin", limb.phase * PERIOD + LEAVES)),
      ...(leaves === undefined || !limb.stands(0).some(({ b }) => b.type === "body" && b.frame?.endsWith(leaves)) ? beside(limb, count * stride, at("crawls/end", limb.phase === 0 ? -half : 0), null) : beside(limb, count * stride, at("crawls/end", -half), at("crawls/end", LEAVES))),
    ]),
    carrier: {
      course: {
        type: "points", frame: onPart("a"), in: { type: "world" }, attitude: { type: "free" },
        points: Array.from({ length: count }, (_, pass) => hips.slice(pass === 0 ? 0 : 1).map(([share, y, z]) => ({ place: ORIGIN, shift: limbs.legs({ y, z: z + pass * stride }), at: at("crawls/begin",(pass + share) * PERIOD) }))).flat(),
      },
      pace: { type: "keyed" }, tolerance: { distance: 0.05, angle: 20 },
    },
  });
}

function onHandsAndFeet(back: number, phase: (side: AutoMovieBodySide, hand: boolean) => 0 | 0.5): readonly ILimb[] {
  return SIDES.flatMap((side): readonly ILimb[] => [
    { id: `${side} hand`, phase: phase(side, true), stands: (z) => [floorWay.palm(side, limbs.legs({ x: 0.237, z: 0.538 + z }), SPAN, STOOD)] }, { id: `${side} foot`, phase: phase(side, false), stands: (z) => [floorWay.tucked(side, limbs.leg(back + z), SPAN)] },
  ]);
}

/** The hips go some legs ahead while the act lasts. */
function covers(act: string, legs: number): IAutoMovieStagingStatement {
  return bodySeen.moved("hips", `${act}/begin`, `${act}/end`, { least: limbs.leg(legs - 0.053), most: limbs.leg(legs + 0.053) }, AXES.ahead);
}

function kneesClear(until: string): readonly IAutoMovieStagingStatement[] {
  return SIDES.map((side) => bodySeen.past(`${side}Knee`, GROUND_TOP, AXES.up, ["crawls/begin", until], { least: limbs.leg(0.022) }));
}

/** Every limb goes a stride in each pass, first the ones and then the others. */
function swings(act: string, count: number, [first, second]: readonly [readonly string[], readonly string[]]): readonly IAutoMovieStagingStatement[] {
  const swung = (part: string, within: IAutoMovieStagingBound): IAutoMovieStagingStatement =>
    bodySeen.moved(part, `${act}/begin`, at(`${act}/begin`, PERIOD / 2), within);
  // As the first ones have landed for the first time, the second ones have not left yet.
  return [
    ...second.map((part) => swung(part, { most: limbs.leg(0.053) })), ...first.map((part) => swung(part, { least: limbs.leg(STRIDE - 0.053) })),
    ...[...first, ...second].map((part) => bodySeen.moved(part, `${act}/begin`, `${act}/end`, { least: limbs.leg(count * STRIDE - 0.053), most: limbs.leg(count * STRIDE + 0.053) })),
  ];
}

const FEET: readonly string[] = SIDES.flatMap((side) => [`${side}Palm`, `${side}ToePads`]);

/** The span that `passes` replaces. */
const SPAN = { from: "begin", to: null, sets: null } as const;

/** Seconds after which an end that has borne the body leaves. */
const LEAVES: number = 0.02;
