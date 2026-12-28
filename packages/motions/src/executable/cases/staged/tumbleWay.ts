import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "../../../internal/whole-body/beat";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { foothold } from "../../../internal/whole-body/foothold";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { GROUND_TOP } from "./GROUND_TOP";
import { footing } from "./footing";
import { limbs } from "./limbs";
import type { sized } from "../../../internal/whole-body/sized";
import { secondsOf } from "./secondsOf";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IBeat = AutoMovieMotionPassage.ICourse.IBeat;
type ISpan = Pick<IContact, "from" | "to" | "sets">;

/**
 * Skills of the person `a` in which hands and feet take turns in bearing the body while it goes
 * over: the act `tumbles`.
 *
 * A skill counts in legs of the person, so it fits whoever does it. Its heights are those of the
 * hips over the ground, of which a stand is 1. The person faces `+Z` at the begin, where they stand
 * on the origin.
 */
export namespace tumbleWay {
  /** A place on the ground, to the left and ahead of the origin. */
  export interface IPlace {
    readonly x: sized.ILength;
    readonly z: sized.ILength;
  }

  /** Where a skill begins, in legs to the left and ahead of where the person stood. */
  export interface IStart {
    readonly x: number;
    readonly z: number;

    /** Added to the names of the beats, so that a second skill has its own. */
    readonly tag?: string;

    /** The foot and the hand that go first. */
    readonly lead: AutoMovieBodySide;
  }

  /** A skill. */
  export interface ISkill {
    readonly beats: readonly [IBeat, ...IBeat[]];

    /** All contacts but those of the feet that stand at the begin and at the end. */
    readonly contacts: readonly IContact[];

    /** The beats at which the feet leave the place where they stood at the begin. */
    readonly leaves: Readonly<Record<AutoMovieBodySide, string>>;

    /** Where it ends, in legs, and where the body looks, in degrees to the left. */
    readonly ends: Pick<IStart, "x" | "z"> & { readonly turn: number };

    /** A foot at the end, until its heel comes up and it leaves, or to the end of the staging. */
    readonly stands: (side: AutoMovieBodySide, until: Pick<ILanding, "rises" | "to">) => readonly IContact[];
  }

  /** When a foot that lands is down: from a beat on its toes, and from another one on its heel too. */
  export interface ILanding extends ISpan {
    /** The beat at which the heel is down. */
    readonly down: string;

    /** The beat at which the heel comes up again. `null`, it stays. */
    readonly rises: string | null;
  }

  /** One skill after the other, and a quiet stand of `rests` seconds, which ends in the beat `stood`. */
  export function goes([first, ...others]: readonly [ISkill, ...ISkill[]], rests: number = RESTS): IAutoMovieStagingGroup {
    const skills: readonly ISkill[] = [first, ...others];
    const { ends } = skills.at(-1)!;
    const [begin, ...beats] = first.beats;
    return AutoMovieMotionPassage.course({
      id: "tumbles", location: here(), from: STAGE_START,
      beats: [begin, ...beats, ...others.flatMap((skill) => skill.beats), beat("stood", rests, { root: standsOver(ends, 1, ends.turn) })],
      contacts: [
        // The heels come up as the skill begins, and each foot leaves from its toes.
        ...SIDES.flatMap((side) => [footing(`${side}Heel`, {}, { from: "begin", to: begin.name, sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: first.leaves[side], sets: null })]),
        ...skills.flatMap(({ contacts, stands }, index) => {
          const next: ISkill | undefined = skills[index + 1];
          return [...contacts, ...SIDES.flatMap((side) => stands(side, next === undefined ? { rises: null, to: null } : { rises: next.beats[0].name, to: next.leaves[side] }))];
        }),
      ],
      balanced: [{ bodies: ["a"], from: "begin", to: begin.name }, { bodies: ["a"], from: "stood", to: null }],
    });
  }

  /** Seconds from the begin of the staging to the end of the stand. */
  export function lasts(skills: readonly ISkill[], rests: number = RESTS): number {
    return rests + secondsOf(skills.flatMap(({ beats }) => beats));
  }

  /** Over the side of the lead: hand, hand, foot, foot. It ends as it began, `ASIDE` legs aside. */
  export function cartwheel({ x, z, lead, tag = "" }: IStart): ISkill {
    const other: AutoMovieBodySide = otherOf(lead);
    const gone = (far: number) => ({ x: x + outOf(lead) * far, z });
    const beside = (far: number): IPlace => inLegs(gone(far));
    const over = (name: string, seconds: number, far: number, high: number, degrees: number, before: string, feet: readonly IAutoMovieMotionPlacing[] = []): IBeat =>
      beat(name + tag, seconds, { root: goesOver(gone(far), high), named: feet, turns: tips(before + tag, "z", -outOf(lead) * degrees) });
    return {
      beats: [
        // The first foot steps to the side, and the body leans after it.
        beat(`ready${tag}`, READY, { root: standsOver(gone(-0.03), 0.99) }), beat(`steps${tag}`, 0.25, { named: [foot(lead, beside(0.3), limbs.leg(0.065))], sets: `ready${tag}` }), over("kick", 0.25, 0.32, 0.93, 25, "steps"),
        over("handsDown", 0.32, 0.45, 0.84, 105, "kick", [foot(other, beside(-0.11), limbs.leg(1.45))]), over("inverted", 0.3, 1.02, 1.1, 180, "handsDown", [foot(other, beside(1.45), limbs.leg(1.88)), foot(lead, beside(0.54), limbs.leg(1.88))]),
        over("firstHandUp", 0.18, 1.23, 1.02, 225, "inverted"), over("firstFootDown", 0.24, 1.48, 0.86, 285, "firstHandUp", [foot(lead, beside(2.1), limbs.leg(1.29))]), over("feetDown", 0.26, 1.74, 0.95, 345, "firstFootDown"),
      ],
      contacts: [
        part("ToePads", lead, beside(0.52), 0, { from: `kick${tag}`, to: `handsDown${tag}`, sets: null }), palm(lead, beside(0.88), { from: `handsDown${tag}`, to: `firstHandUp${tag}`, sets: `steps${tag}` }),
        palm(other, beside(1.29), { from: `inverted${tag}`, to: `firstFootDown${tag}`, sets: `kick${tag}` }),
      ],
      leaves: { left: lead === "left" ? `ready${tag}` : `kick${tag}`, right: lead === "right" ? `ready${tag}` : `kick${tag}` }, ends: { ...gone(ASIDE), turn: 0 },
      stands: (side, until) => lands(side, beside(side === lead ? ASIDE + 0.11 : ASIDE - 0.11), 0, { from: side === lead ? `feetDown${tag}` : `firstFootDown${tag}`, down: `feetDown${tag}`, sets: null, ...until }),
    };
  }

  /** Legs that a cartwheel goes aside, and a round-off or a handspring ahead. */
  export const ASIDE: number = 1.83;
  export const AHEAD: number = 2.37;

  /** Ahead over both hands and off them again. A round-off turns half round over the hands and looks back at the end, and a handspring looks on. */
  export function springs(kind: "roundOff" | "frontHandspring", { x, z, lead, tag = "" }: IStart): ISkill {
    const other: AutoMovieBodySide = otherOf(lead);
    const turned: boolean = kind === "roundOff";
    const gone = (far: number, aside: number = 0) => ({ x: x + aside, z: z + far });
    const ahead = (far: number, aside: number = 0): IPlace => inLegs(gone(far, aside));
    // The side of the lead goes ahead, so the body turns to the other side.
    const twist = (degrees: number): number => (turned ? -outOf(lead) * degrees : 0);
    const over = (name: string, seconds: number, far: number, high: number, [degrees, round]: readonly [number, number], before: string, feet: readonly IAutoMovieMotionPlacing[] = []): IBeat =>
      beat(name + tag, seconds, { root: goesOver(gone(far), high), named: feet, turns: tips(before + tag, "x", degrees, twist(round)) });
    const bears: ISpan = { from: `handsDown${tag}`, to: `release${tag}`, sets: `steps${tag}` };
    return {
      beats: [
        beat(`ready${tag}`, READY, { root: standsOver(gone(0, -0.055 * outOf(lead)), 0.99) }), beat(`steps${tag}`, 0.25, { named: [foot(lead, ahead(0.27, 0.11 * outOf(lead)), limbs.leg(0.085))], sets: `ready${tag}` }), over("kick", 0.25, 0.45, 0.92, [40, 0], "steps"),
        over("handsDown", 0.3, 0.67, 0.88, [110, 45], "kick", [foot(other, ahead(0.11, 0.11 * outOf(other)), limbs.leg(1.56))]), over("inverted", 0.26, 1.16, 1.14, [180, 90], "handsDown", SIDES.map((side) => foot(side, ahead(1.1, 0.085 * outOf(side)), limbs.leg(2.1)))),
        // Both hands push off when the body is past them.
        over("release", 0.16, 1.53, 1.18, [220, 150], "inverted"), beat(`feetDown${tag}`, 0.34, { turns: tips(`release${tag}`, "x", turned ? 370 : 345, twist(180)) }),
        beat(`absorbed${tag}`, 0.25, { root: standsOver(gone(AHEAD + (turned ? 0.09 : -0.09)), 0.84, twist(180)), sets: `feetDown${tag}` }),
      ],
      contacts: [
        part("ToePads", lead, ahead(0.56, 0.11 * outOf(lead)), 0, { from: `kick${tag}`, to: `handsDown${tag}`, sets: null }),
        ...(turned ? [palm(lead, ahead(1.08, 0.055 * outOf(lead)), bears, twist(60)), palm(other, ahead(1.33, 0.055 * outOf(lead)), bears, twist(100))] : SIDES.map((side) => palm(side, ahead(1.2, 0.22 * outOf(side)), bears, 0))),
      ],
      leaves: { left: lead === "left" ? `ready${tag}` : `kick${tag}`, right: lead === "right" ? `ready${tag}` : `kick${tag}` }, ends: { ...gone(AHEAD), turn: twist(180) },
      // Who lands turned has the left foot where the right one would be.
      stands: (side, until) => lands(side, ahead(AHEAD, (turned ? -0.11 : 0.11) * outOf(side)), twist(180), { from: `feetDown${tag}`, down: `absorbed${tag}`, sets: `release${tag}`, ...until }),
    };
  }

  /** The hips at a place and a height over the ground or over another level site, turned however another statement says. */
  export function rootAt({ x, z }: IPlace, y: sized.ILength, distance: number = 0.06, on: IAutoMovieFrameReference = { type: "world" }): IAutoMovieMotionPlacing {
    return { frame: onPart("a"), in: on, place: { x, y, z }, spread: { distance, angle: 20 } };
  }

  /** The hips upright at a place and a height, looking some degrees to the left. */
  export function hipsAt({ x, z }: IPlace, y: sized.ILength, turn: number = 0, on?: IAutoMovieFrameReference): IAutoMovieMotionPlacing {
    return { ...rootAt({ x, z }, y, undefined, on), facing: turn, spread: { distance: 0.05, angle: 12 } };
  }

  /** The hips at a place of a skill, as high as a share of the stand they began in. */
  function goesOver(place: Pick<IStart, "x" | "z">, high: number): IAutoMovieMotionPlacing {
    return rootAt(inLegs(place), limbs.leg(high - 1), undefined, STOOD);
  }

  /** The same with the body upright. */
  function standsOver(place: Pick<IStart, "x" | "z">, high: number, turn?: number): IAutoMovieMotionPlacing {
    return hipsAt(inLegs(place), limbs.leg(high - 1), turn, STOOD);
  }

  function inLegs({ x, z }: Pick<IStart, "x" | "z">): IPlace {
    return { x: limbs.leg(x), z: limbs.leg(z) };
  }

  /** A sole in the air. */
  export function foot(side: AutoMovieBodySide, { x, z }: IPlace, y: sized.ILength): IAutoMovieMotionPlacing {
    return { frame: onPart("a", `${side}Sole`), in: { type: "world" }, place: { x, y, z }, spread: { distance: 0.12, angle: 45 } };
  }

  /**
   * How the hips are turned at a beat, on the way there from another beat.
   *
   * @param axis Axis of the world about which the body goes over.
   * @param degrees By how much it has gone over since it stood facing ahead.
   * @param twist By how much it has turned to its left about its own length.
   */
  export function tips(from: string, axis: "x" | "z", degrees: number, twist: number = 0): NonNullable<IBeat["turns"]> {
    const world: IAutoMovieVector3 = { x: axis === "x" ? Math.sign(degrees) : 0, y: 0, z: axis === "z" ? Math.sign(degrees) : 0 };
    return {
      from, frame: onPart("a"), in: shifted({ type: "world" }, undefined, { ...LEVEL, turns: [{ axis, degrees }, { axis: "y", degrees: twist }] }),
      // The axis is stated in the turned frame, and going over leaves it where it is.
      axis: AutoMovieGeometryQuaternion.rotateVector(rotatedBy("y", -twist), world), count: 0, hold: { turnX: bounded(15), turnY: bounded(25), turnZ: bounded(15) },
    };
  }

  /** A palm that bears on the ground, or on another level site, with the fingers some degrees to the left of ahead, or anywhere when absent. */
  export function palm(side: AutoMovieBodySide, { x, z }: IPlace, span: ISpan, turn?: number, on: IAutoMovieFrameReference = GROUND_TOP): IContact {
    return { a: shifted(on, { x, z }, turnedBy("y", turn ?? 0)), b: onPart("a", `${side}Palm`), hold: { ...PLACED, turnX: bounded(25), turnY: turn === undefined ? OPEN : bounded(35), turnZ: bounded(25) }, ...span };
  }

  /** A whole sole flat on the ground, or on another level site, with the toes some degrees to the left of ahead. */
  export function sole(side: AutoMovieBodySide, { x, z }: IPlace, turn: number, span: ISpan, on: IAutoMovieFrameReference = GROUND_TOP): IContact {
    return { a: shifted(on, { x, z }, turnedBy("y", turn)), b: onPart("a", `${side}Sole`), hold: { ...foothold.HOLDS.Sole, turnY: TOES }, ...span };
  }

  /** The heel or the toes alone, where they are under a foot whose sole would lie flat at a place. The person stands flat at the begin. */
  export function part(name: "Heel" | "ToePads", side: AutoMovieBodySide, { x, z }: IPlace, turn: number, span: ISpan, on: IAutoMovieFrameReference = GROUND_TOP): IContact {
    const under = (end: foothold.End): IAutoMovieFrameReference => facing(held(onPart("a", `${side}${end}`), STAGE_START));
    return {
      a: { type: "carried", frame: under(name), from: under("Sole"), to: shifted(on, { x, z }, turnedBy("y", turn)) }, b: onPart("a", `${side}${name}`),
      hold: { ...foothold.HOLDS[name], turnY: TOES }, ...span,
    };
  }

  /** A foot that comes down on its toes and then on its heel, and leaves the other way round. */
  export function lands(side: AutoMovieBodySide, place: IPlace, turn: number, { down, rises, ...span }: ILanding, on?: IAutoMovieFrameReference): readonly IContact[] {
    return [part("ToePads", side, place, turn, span, on), part("Heel", side, place, turn, { from: down, to: rises, sets: null }, on)];
  }
}

/** Degrees by which the toes may point beside the stated way. */
const TOES = bounded(35);
const STOOD: IAutoMovieFrameReference = held(onPart("a"), STAGE_START);
const PLACED: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO };

/** Seconds before the first foot of a skill leaves, and of the stand at the end. */
const READY: number = 0.3;
const RESTS: number = 0.4;
