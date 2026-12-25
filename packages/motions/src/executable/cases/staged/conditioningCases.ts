import { AutoMovieArchetypeExerciseBike, AutoMovieArchetypeJumpRope, AutoMovieArchetypeRowingMachine } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieStagingGroup } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { withJoints } from "./withJoints";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { armAt } from "./armAt";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footing } from "./footing";
import type { handAt } from "./handAt";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { satCase } from "./satCase";
import { seatWay } from "./seatWay";
import { setCase } from "./setCase";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IPose = Omit<setCase.IPosition, "name" | "arrives">;

/**
 * Work that raises the breath: a skip with high knees, an exercise bike, a rowing machine and a
 * jump rope.
 *
 * All lengths, degrees and seconds are chosen.
 */
export function conditioningCases(): readonly IStagedCase[] {
  return [...SIDES.map(aSkip), cycling(), rowing(), jumpRope()];
}

/** One knee after the other drives up while the other leg hops, and the arms go against the legs. */
function aSkip(lead: AutoMovieBodySide): IStagedCase {
  const turns = [lead, otherOf(lead)];
  return setCase(`conditioning-a-skip-${lead}`, {
    positions: turns.flatMap((side): readonly setCase.IPosition[] => {
      const [n, x]: readonly [string, number] = [named(side), 0.07 * outOf(otherOf(side))];
      const knee = (rise: number): IPose["feet"] => [floorWay.raised(`${side}LowerLeg`, limbs.metres({ y: 0.865 + rise, z: 0.42 })), floorWay.raised(`${side}Foot`, limbs.metres({ y: 0.44 + rise, z: 0.35 }))];
      const arms: Pick<IPose, "arms" | "hands"> = { arms: HANGING, hands: { [side]: { fingers: FINGERS.eased, at: armAt(-20, 90) }, [otherOf(side)]: { fingers: FINGERS.eased, at: armAt(45, 90) } } };
      return [
        { hips: limbs.metres({ x, y: -0.06 }), ...arms, feet: knee(-0.06), name: `loaded${n}`, arrives: 0.25 }, { hips: limbs.metres({ x, y: 0.04 }), ...arms, feet: knee(0.04), name: `takeoff${n}`, arrives: 0.13 },
        { hips: null, ...arms, feet: knee(0.04 + APEX), name: `apex${n}`, arrives: HOP / 2 }, { hips: null, ...arms, feet: knee(0.04), name: `landed${n}`, arrives: HOP / 2 },
        { hips: limbs.metres({ x, y: -0.05 }), ...arms, feet: knee(-0.05), sets: `landed${n}`, name: `absorbed${n}`, arrives: 0.13 }, { hips: {}, arms: HANGING, hands: onSides({ fingers: FINGERS.eased, at: armAt(10, 60) }), name: `down${n}`, arrives: 0.2 },
      ];
    }),
    contacts: turns.flatMap((side, index): readonly IContact[] => {
      const [n, other, since]: readonly [string, AutoMovieBodySide, string] = [named(side), otherOf(side), index === 0 ? "begin" : `down${named(lead)}`];
      const until: string | null = index === 0 ? `down${n}` : null;
      return [
        ...(index === 0 ? FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: since, to: "still", sets: null })) : []),
        footing(`${other}Heel`, {}, { from: since, to: `loaded${n}`, sets: null }), footing(`${other}ToePads`, {}, { from: since, to: `takeoff${n}`, sets: null }),
        footing(`${other}ToePads`, {}, { from: `landed${n}`, to: until, sets: null }), footing(`${other}Heel`, {}, { from: `absorbed${n}`, to: until, sets: `landed${n}` }),
        ...(index === 0 ? [] : FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: `down${n}`, to: null, sets: null }))),
      ];
    }),
    balanced: [{ bodies: ["a"], from: `down${named(otherOf(lead))}`, to: null }],
    also: turns.flatMap((side) => {
      const [n, other]: readonly [string, AutoMovieBodySide] = [named(side), otherOf(side)];
      return [
        ...SIDES.map((foot) => seen.past(`${foot}ToePads`, onPart("ground", "top"), AXES.up, `set/apex${n}`, { least: limbs.leg(0.011) })), seen.moved("hips", `set/loaded${n}`, `set/apex${n}`, { least: limbs.leg(0.022) }, AXES.up),
        seen.past(`${side}Foot`, onPart("ground", "top"), AXES.up, `set/landed${n}`, { least: limbs.leg(0.108) }), seen.past(`${other}Palm`, `${side}Palm`, AXES.ahead, `set/takeoff${n}`, { least: limbs.arm(0.345) }),
        seen.bent(`${side}UpperLeg`, `set/takeoff${n}`, 72, 88), seen.bent(`${side}LowerLeg`, `set/takeoff${n}`, 82, 98),
      ];
    }),
  });
}

/** Both feet on the pedals of a bike that stands, which turn twice in two seconds. */
function cycling(): IStagedCase {
  const pose: IPose = { hips: {}, chest: limbs.metres({ z: 0.155 }), arms: HANGING, hands: GRIPPED };
  const ride = ["set/drive1", "set/pedalled"] as const;
  return satCase("machine-cycling", { on: { x: 0, y: 0.8, z: -0.2 }, sole: 0.32 }, {
    positions: [{ ...pose, name: "ready", arrives: 1.4 }, { ...pose, name: "drive1", arrives: 0.3 }, { ...pose, name: "half1", arrives: 0.5 }, { ...pose, name: "drive2", arrives: 0.5 }, { ...pose, name: "pedalled", arrives: 1 }],
    contacts: [
      saddle("saddle"),
      ...SIDES.flatMap((side): readonly IContact[] => [
        { a: onPart("machine", `${side}Pedal`), b: onPart("a", `${side}ToePads`), hold: PEDALS, from: "ready", to: null, sets: "still" }, barGrip.touch(side, { on: onPart("machine", `${side}Grip`), radius: 0.015 }, { from: "ready", to: null, sets: "still" }),
      ]),
    ],
    balanced: [], fingers: FINGERS.eased,
    beside: () => [withJoints(placeModel({
      declaration: AutoMovieArchetypeExerciseBike.create({
        location: here(), id: "machine", saddleHeight: 0.8, handlebarWidth: 0.48, crank: CRANK, handlebarHeight: 1.075, saddleWidth: 0.16, bracket: 0.3, reach: 0.45, setback: 0.2, stance: 0.16, grip: 0.03, hand: 0.12,
        pedalWidth: 0.09, pedalDepth: 0.08, pedalThickness: 0.02, saddleDepth: 0.26, saddleThickness: 0.03, baseHeight: 0.06, tube: 0.025, crankRadius: 0.01,
      }, 1), at: ORIGIN, fixed: true,
    }), [{ of: "crank", value: 90 }])],
    also: [
      // Both arms of the crank lie level as the feet come to them.
      turning("machine", "crank", [[0, 90], [1.7, 90], [0.5, 270], [0.5, 450], [0.5, 630], [0.5, 810]]), seen.moved("hips", "set/drive1", ride, { most: limbs.leg(0.032) }),
      ...SIDES.flatMap((side) => {
        const pedal = onPart("machine", `${side}Pedal`);
        return [seen.moved(pedal, "set/drive1", "set/half1", { least: 2 * CRANK - 0.03, most: 2 * CRANK + 0.03 }), seen.apart(`${side}FootTop`, pedal, ride, { most: 0.15 }), seen.moved(`${side}Foot`, "set/drive1", "set/half1", { least: limbs.leg(0.269) })];
      }),
    ],
  });
}

/** Legs, trunk and arms pull the handle one after the other, and go back the other way round. */
function rowing(): IStagedCase {
  // The machine fixes the foot plates. The hips, the chest over them and the handle go so far from there as the legs, the trunk and the arms are long.
  const at = (hips: number, lean: number, handle: number | null): IPose => ({
    over: { z: PLATES - ROWER }, hips: limbs.metres({ z: hips }), chest: limbs.metres({ z: hips + lean }), arms: HANGING, hands: GRIPPED,
    ...(handle === null ? {} : { feet: [{ frame: shifted(onPart("machine", "leftGrip"), { x: -0.125 }), in: shifted({ type: "world" }, { z: PLATES }), place: { x: 0, z: limbs.metre(handle) }, spread: { distance: 0.03, angle: 10 } }] }),
  });
  const [caught, driven, finished, away]: readonly [IPose, IPose, IPose, IPose] = [at(-0.51, 0.13, 0.14), at(-0.93, 0.045, -0.4), at(-0.93, -0.065, -0.79), at(-0.93, 0.045, -0.42)];
  const raised = (side: AutoMovieBodySide): IPose => ({ hips: {}, arms: HANGING, feet: [floorWay.raised(`${side}Foot`, { y: 0.48, z: 0.5 })] });
  const handle = onPart("machine", "leftGrip");
  return satCase("machine-rowing", { on: { x: 0, y: SEAT, z: ROWER } }, {
    positions: [
      { ...raised("right"), name: "rightUp", arrives: 0.5 }, { hips: {}, arms: HANGING, name: "rightOn", arrives: 0.4 }, { ...raised("left"), name: "leftUp", arrives: 0.5 }, { hips: {}, arms: HANGING, name: "leftOn", arrives: 0.4 }, { ...at(-0.51, 0.13, null), name: "catch1", arrives: 0.9 },
      ...TWICE.flatMap((n) => [{ ...driven, name: `legsEnd${n}`, arrives: 0.6 }, { ...finished, name: `finish${n}`, arrives: 0.4 }, { ...away, name: `handsAway${n}`, arrives: 0.4 }, { ...caught, name: n === 1 ? "catch2" : "returned", arrives: 0.8 }]),
    ],
    contacts: [
      saddle("seat"), ...FOOT_PARTS.flatMap((part) => [footing(`right${part}`, {}, { from: "begin", to: "still", sets: null }), footing(`left${part}`, {}, { from: "begin", to: "rightOn", sets: null })]),
      ...SIDES.flatMap((side): readonly IContact[] => [
        { a: onPart("machine", `${side}Foot`), b: onPart("a", `${side}Sole`), from: `${side}On`, to: null, sets: null }, barGrip.touch(side, { on: onPart("machine", `${side}Grip`), radius: 0.016 }, { from: "catch1", to: null, sets: "leftOn" }),
      ]),
    ],
    balanced: [], fingers: FINGERS.eased,
    beside: () => [withJoints(placeModel({
      declaration: AutoMovieArchetypeRowingMachine.create({
        location: here(), id: "machine", legs: "standard", handleWidth: 0.5, rail: 0.08, seatWidth: 0.3, seatDepth: 0.25, seatThickness: 0.05, reach: 0.8, plateWidth: 0.12, plateHeight: 0.28, plateThickness: 0.02, tilt: 40, grip: 0.032, footDepth: 0.06,
        caseWidth: 0.5, caseHeight: 0.5, caseDepth: 0.3, handleRise: 0.35, handleInset: 0.32, plateInset: 0.55, plateGap: 0.04, seatTravel: 0.8, handleTravel: 1.1,
      }, 1), at: ORIGIN, fixed: true,
    }), [{ of: "seatTravel", value: 0.2 }])],
    also: [
      ...along("hips", "catch1", "legsEnd1", 0.4, 0.6), ...along("hips", "legsEnd1", "finish1", 0, 0.08), ...along(handle, "catch1", "legsEnd1", 0.4, 0.6), ...along(handle, "legsEnd1", "finish1", 0.2, 0.4), ...along(handle, "finish1", "handsAway1", 0.2, 0.4),
      ...along("hips", "finish1", "handsAway1", 0, 0.08), ...along("hips", "handsAway1", "catch2", 0.4, 0.6),
    ],
  });
}

/** Three jumps over a rope that goes round once for each, turned by hands that stay beside the hips. */
function jumpRope(): IStagedCase {
  // A bar along the way of the hands, with both thumbs in.
  const turns: handAt.IPlace = { from: "world", out: limbs.metre(0.386), up: limbs.metre(0.99), ahead: limbs.metre(0.05), fingers: AXES.ahead, palm: AXES.down };
  const pose: Pick<IPose, "arms" | "hands"> = { arms: HANGING, hands: onSides({ fingers: FINGERS.gripped, at: turns }) };
  const flight: number = 0.25;
  const apex: number = (STAGE_GRAVITY * flight ** 2) / 8;
  const rest = (part: string, n: number): IContact => footing(part, {}, { from: n === 1 ? "begin" : `landed${n - 1}`, to: part.endsWith("Heel") ? `low${n}` : `takeoff${n}`, sets: null });
  return setCase("machine-jump-rope", {
    positions: [
      { hips: {}, ...pose, name: "takes", arrives: 0.8 }, { hips: {}, ...pose, name: "turn1", arrives: 0.2 },
      ...THRICE.flatMap((n): readonly setCase.IPosition[] => [
        { hips: limbs.metres({ y: -0.06, z: -0.04 }), ...pose, ...(n === 1 ? {} : { sets: `landed${n - 1}` }), name: `low${n}`, arrives: n === 1 ? 0.375 : 0.17 }, { hips: limbs.metres({ y: 0.04 }), ...pose, name: `takeoff${n}`, arrives: n === 1 ? 0.2 : 0.18 },
        { hips: null, ...pose, feet: SIDES.map((side) => floorWay.raised(`${side}Sole`, limbs.metres({ y: apex + 0.03 }))), name: `ropeUnder${n}`, arrives: flight / 2 }, { hips: null, ...pose, name: `landed${n}`, arrives: flight / 2 },
      ]),
      { hips: limbs.metres({ y: -0.06, z: -0.04 }), ...pose, sets: "landed3", name: "absorbed", arrives: 0.15 }, { hips: {}, ...pose, name: "stood", arrives: 0.4 },
    ],
    contacts: [
      ...SIDES.flatMap((side) => FOOT_PARTS.flatMap((part) => [...THRICE.map((n) => rest(`${side}${part}`, n)), footing(`${side}${part}`, {}, { from: "landed3", to: null, sets: null })])),
      // The left hand holds the rope from the begin, and the right one takes its other end.
      barGrip.touch("right", { on: onPart("rope", "rightGrip"), radius: 0.01, hold: "firm" }, { from: "takes", to: null, sets: "still" }),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "low1" }, { bodies: ["a"], from: "stood", to: null }], fingers: FINGERS.gripped,
    beside: () => [inHand.placed(withJoints(placeModel({ declaration: AutoMovieArchetypeJumpRope.create({ location: here(), id: "rope", mass: 0.15, gripDiameter: 0.02, cable: "10ft", handle: "SR-1", swing: { separation: 0.6, reach: 0.95 } }, 1), at: ORIGIN }), []))],
    also: [
      inHand.round("left", "rope", "leftGrip", 0.01),
      // Behind the heels at first, then over the head and down before the feet.
      turning("rope", "ropeTurn", [[0, 250], [1.3, 250], [0.7, 540], [0.6, 900], [0.6, 1260], [0.5, 1400]]),
      ...THRICE.flatMap((n) => SIDES.map((side) => seen.past(`${side}Sole`, onPart("rope", "cordTop"), AXES.up, `set/ropeUnder${n}`, { least: 0 }))),
      ...THRICE.map((n) => seen.past(onPart("rope", "cordTop"), "hips", AXES.up, `set/ropeUnder${n}`, { most: limbs.metre(-0.7) })), ...THRICE.map((n) => seen.moved("hips", `set/low${n}`, `set/ropeUnder${n}`, { least: limbs.leg(0.087) }, AXES.up)),
    ],
  });
}

/** A joint of a thing goes evenly through values, each some seconds after the one before. */
function turning(body: string, of: string, rows: readonly (readonly [when: number, value: number])[]): IAutoMovieStagingGroup {
  const [first, ...others] = rows.map(([when, value]) => ({ when, values: [{ of, value }] as const }));
  return AutoMovieMotionPosture.play({ id: `${body} turns`, location: here(), from: STAGE_START, body, pace: { type: "keyed" }, keys: [first!, ...others] });
}

/** How far a part goes along the ground between two moments, as metres of the figure whose hips are 0.93 m high. */
function along(part: seen.IPart, from: string, to: string, least: number, most: number): NonNullable<setCase.ISet["also"]> {
  const back: boolean = to.startsWith("legsEnd") || to.startsWith("finish");
  return [seen.moved(part, `set/${from}`, `set/${to}`, { least: limbs.metre(least === 0 ? -most : least), most: limbs.metre(most) }, { x: 0, y: 0, z: back ? -1 : 1 })];
}

/** What the person sits on, which may itself move. */
function saddle(site: string): IContact {
  return { ...seatWay.bears({ from: "begin", to: null, sets: null }, onPart("machine", site)), hold: { x: KEPT, y: ZERO, z: KEPT, turnX: bounded(50), turnY: bounded(8), turnZ: bounded(30) } };
}

/** The side as the end of a name. */
function named(side: AutoMovieBodySide): string {
  return side === "left" ? "Left" : "Right";
}

const TWICE: readonly number[] = [1, 2];
const THRICE: readonly number[] = [1, 2, 3];

/** Seconds in the air of one skip, and metres that they lift the body. */
const HOP: number = 0.19;
const APEX: number = (STAGE_GRAVITY * HOP ** 2) / 8;

/** Metres of an arm of the crank, from the ground to the seat of the rower, and from the middle of the rail ahead to where the person sits at the begin and to the middle of the foot plates. */
const CRANK: number = 0.165;
const SEAT: number = 0.3556;
const ROWER: number = 0.05;
const PLATES: number = 0.76;

const GRIPPED = onSides({ fingers: FINGERS.gripped });
const KEPT = { type: "kept", at: at(STAGE_START.id) } as const;

/** The ball of the foot is on the axle of the pedal, and the foot tilts over it. */
const PEDALS: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(30), turnY: bounded(12), turnZ: bounded(10) };
