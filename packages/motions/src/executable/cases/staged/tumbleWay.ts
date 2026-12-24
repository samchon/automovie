import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { turnedBy } from "../../../internal/test/staging/turnedBy";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "./beat";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IBeat = AutoMovieMotionPassage.ICourse.IBeat;
type ISpan = Pick<IContact, "from" | "to" | "sets">;

/**
 * Skills of the person `a` in which hands and feet take turns in bearing the body while it goes
 * over: the act `tumbles`.
 *
 * All places are stated on the ground for the average man, and `size` scales them for another
 * person. The person faces `+Z` at the begin.
 */
export namespace tumbleWay {
  /** A place on the ground, metres to the left and ahead of the origin. */
  export interface IPlace {
    readonly x: number;
    readonly z: number;
  }

  /** Where a skill begins, and by whom. */
  export interface IStart extends IPlace {
    /** Added to the names of the beats, so that a second skill has its own. */
    readonly tag?: string;

    /** Share of the lengths of the average man. */
    readonly size?: number;

    /** The foot and the hand that go first. */
    readonly lead: AutoMovieHumanSide;
  }

  /** A skill. */
  export interface ISkill {
    readonly beats: readonly [IBeat, ...IBeat[]];

    /** All contacts but those of the feet that stand at the begin and at the end. */
    readonly contacts: readonly IContact[];

    /** The beats at which the feet leave the place where they stood at the begin. */
    readonly leaves: Readonly<Record<AutoMovieHumanSide, string>>;

    /** Where it ends, how high the hips then stand and where the body looks, in degrees to the left. */
    readonly ends: IPlace & { readonly high: number; readonly turn: number };

    /** A foot at the end, until a beat or to the end of the staging. */
    readonly stands: (side: AutoMovieHumanSide, to: string | null) => IContact;
  }

  /** One skill after the other, and a quiet stand of `rests` seconds, which ends in the beat `stood`. */
  export function goes([first, ...others]: readonly [ISkill, ...ISkill[]], rests: number = RESTS): IAutoMovieStagingGroup {
    const skills: readonly ISkill[] = [first, ...others];
    const { ends } = skills.at(-1)!;
    const [begin, ...beats] = first.beats;
    return AutoMovieMotionPassage.course({
      id: "tumbles", location: here(), from: STAGE_START,
      beats: [begin, ...beats, ...others.flatMap((skill) => skill.beats), beat("stood", rests, { root: hipsAt(ends, ends.high, ends.turn) })],
      contacts: [
        ...SIDES.map((side): IContact => ({ a: onPart("ground", "top"), b: onPart("a", `${side}Sole`), hold: { x: KEPT, y: ZERO, z: KEPT, turnX: some(40), turnY: some(20), turnZ: some(20) }, from: "begin", to: first.leaves[side], sets: null })),
        ...skills.flatMap(({ contacts, stands }, index) => [...contacts, ...SIDES.map((side) => stands(side, skills[index + 1]?.leaves[side] ?? null))]),
      ],
      balanced: [{ bodies: ["a"], from: "begin", to: begin.name }, { bodies: ["a"], from: "stood", to: null }],
    });
  }

  /** Seconds from the begin of the staging to the end of the stand. */
  export function lasts(skills: readonly ISkill[], rests: number = RESTS): number {
    return rests + skills.flatMap(({ beats }) => beats).reduce((sum, { arrives }) => sum + (typeof arrives === "number" ? arrives : 0), 0);
  }

  /** Over the side of the lead: hand, hand, foot, foot. It ends as it began, 1.7 m aside. */
  export function cartwheel({ x, z, lead, size = 1, tag = "" }: IStart): ISkill {
    const other: AutoMovieHumanSide = OTHER[lead];
    const beside = (far: number): IPlace => ({ x: x + out(lead) * far * size, z });
    const over = (name: string, seconds: number, far: number, high: number, degrees: number, before: string, feet: readonly IAutoMovieMotionPlacing[] = []): IBeat =>
      beat(name + tag, seconds, { root: rootAt(beside(far), high * size), named: feet, turns: tips(before + tag, "z", -out(lead) * degrees) });
    return {
      beats: [
        // The first foot steps to the side, and the body leans after it.
        beat(`ready${tag}`, READY, { root: hipsAt(beside(-0.03), 0.92 * size) }), beat(`steps${tag}`, 0.25, { named: [foot(lead, beside(0.28), 0.06 * size)], sets: `ready${tag}` }), over("kick", 0.25, 0.3, 0.86, 25, "steps"),
        over("handsDown", 0.32, 0.42, 0.78, 105, "kick", [foot(other, beside(-0.1), 1.35 * size)]), over("inverted", 0.3, 0.95, 1.02, 180, "handsDown", [foot(other, beside(1.35), 1.75 * size), foot(lead, beside(0.5), 1.75 * size)]),
        over("firstHandUp", 0.18, 1.14, 0.95, 225, "inverted"), over("firstFootDown", 0.24, 1.38, 0.8, 285, "firstHandUp", [foot(lead, beside(1.95), 1.2 * size)]), over("feetDown", 0.26, 1.62, 0.88, 345, "firstFootDown"),
      ],
      contacts: [
        sole(lead, beside(0.48), 0, { from: `kick${tag}`, to: `handsDown${tag}`, sets: null }), palm(lead, beside(0.82), { from: `handsDown${tag}`, to: `firstHandUp${tag}`, sets: `steps${tag}` }),
        palm(other, beside(1.2), { from: `inverted${tag}`, to: `firstFootDown${tag}`, sets: `kick${tag}` }),
      ],
      leaves: { left: lead === "left" ? `ready${tag}` : `kick${tag}`, right: lead === "right" ? `ready${tag}` : `kick${tag}` }, ends: { ...beside(1.7), high: 0.93 * size, turn: 0 },
      stands: (side, to) => (side === lead ? sole(side, beside(1.8), 0, { from: `feetDown${tag}`, to, sets: null }) : sole(side, beside(1.6), 0, { from: `firstFootDown${tag}`, to, sets: null })),
    };
  }

  /** Ahead over both hands and off them again. A round-off turns half round over the hands and looks back at the end, and a handspring looks on. */
  export function springs(kind: "roundOff" | "frontHandspring", { x, z, lead, size = 1, tag = "" }: IStart): ISkill {
    const other: AutoMovieHumanSide = OTHER[lead];
    const turned: boolean = kind === "roundOff";
    const ahead = (far: number, aside: number = 0): IPlace => ({ x: x + aside, z: z + far * size });
    // The side of the lead goes ahead, so the body turns to the other side.
    const twist = (degrees: number): number => (turned ? -out(lead) * degrees : 0);
    const over = (name: string, seconds: number, far: number, high: number, [degrees, round]: readonly [number, number], before: string, feet: readonly IAutoMovieMotionPlacing[] = []): IBeat =>
      beat(name + tag, seconds, { root: rootAt(ahead(far), high * size), named: feet, turns: tips(before + tag, "x", degrees, twist(round)) });
    const bears: ISpan = { from: `handsDown${tag}`, to: `release${tag}`, sets: `steps${tag}` };
    return {
      beats: [
        beat(`ready${tag}`, READY, { root: hipsAt(ahead(0, -0.05 * out(lead)), 0.92 * size) }), beat(`steps${tag}`, 0.25, { named: [foot(lead, ahead(0.25, 0.1 * out(lead)), 0.08 * size)], sets: `ready${tag}` }), over("kick", 0.25, 0.42, 0.85, [40, 0], "steps"),
        over("handsDown", 0.3, 0.62, 0.82, [110, 45], "kick", [foot(other, ahead(0.1, 0.1 * out(other)), 1.45 * size)]), over("inverted", 0.26, 1.08, 1.06, [180, 90], "handsDown", SIDES.map((side) => foot(side, ahead(1.02, 0.08 * out(side)), 1.95 * size))),
        // Both hands push off when the body is past them.
        over("release", 0.16, 1.42, 1.1, [220, 150], "inverted"), beat(`feetDown${tag}`, 0.34, { turns: tips(`release${tag}`, "x", turned ? 370 : 345, twist(180)) }),
        beat(`absorbed${tag}`, 0.25, { root: hipsAt(ahead(turned ? 2.28 : 2.12), 0.78 * size, twist(180)), sets: `feetDown${tag}` }),
      ],
      contacts: [
        sole(lead, ahead(0.52, 0.1 * out(lead)), 0, { from: `kick${tag}`, to: `handsDown${tag}`, sets: null }),
        ...(turned ? [palm(lead, ahead(1, 0.05 * out(lead)), bears, twist(60)), palm(other, ahead(1.24, 0.05 * out(lead)), bears, twist(100))] : SIDES.map((side) => palm(side, ahead(1.12, 0.2 * out(side)), bears, 0))),
      ],
      leaves: { left: lead === "left" ? `ready${tag}` : `kick${tag}`, right: lead === "right" ? `ready${tag}` : `kick${tag}` }, ends: { ...ahead(2.2), high: 0.93 * size, turn: twist(180) },
      // Who lands turned has the left foot where the right one would be.
      stands: (side, to) => sole(side, ahead(2.2, (turned ? -0.1 : 0.1) * out(side)), twist(180), { from: `feetDown${tag}`, to, sets: `release${tag}` }),
    };
  }

  /** The hips at a place and a height, turned however another statement says. */
  export function rootAt({ x, z }: IPlace, y: number, distance: number = 0.06): IAutoMovieMotionPlacing {
    return { frame: onPart("a"), in: { type: "world" }, place: { x, y, z }, spread: { distance, angle: 20 } };
  }

  /** The hips upright at a place and a height, looking some degrees to the left. */
  export function hipsAt({ x, z }: IPlace, y: number, turn: number = 0): IAutoMovieMotionPlacing {
    return { ...rootAt({ x, z }, y), facing: turn, spread: { distance: 0.05, angle: 12 } };
  }

  /** A sole in the air. */
  export function foot(side: AutoMovieHumanSide, { x, z }: IPlace, y: number): IAutoMovieMotionPlacing {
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
    const { multiply, rotateVector } = AutoMovieGeometryQuaternion;
    const world: IAutoMovieVector3 = { x: axis === "x" ? Math.sign(degrees) : 0, y: 0, z: axis === "z" ? Math.sign(degrees) : 0 };
    return {
      from, frame: onPart("a"), in: shifted({ type: "world" }, undefined, multiply(turnedBy(axis, degrees), turnedBy("y", twist))),
      // The axis is stated in the turned frame, and going over leaves it where it is.
      axis: rotateVector(turnedBy("y", -twist), world), count: 0, hold: { turnX: some(15), turnY: some(25), turnZ: some(15) },
    };
  }

  /** A palm that bears on the ground, or on another level site, with the fingers some degrees to the left of ahead, or anywhere when absent. */
  export function palm(side: AutoMovieHumanSide, { x, z }: IPlace, span: ISpan, turn?: number, on: IAutoMovieFrameReference = onPart("ground", "top")): IContact {
    return { a: shifted(on, { x, z }, turnedBy("y", turn ?? 0)), b: onPart("a", `${side}Palm`), hold: { ...PLACED, turnX: some(25), turnY: turn === undefined ? { type: "open" } : some(35), turnZ: some(25) }, ...span };
  }

  /** A sole on the ground, or on another level site, with the toes some degrees to the left of ahead. */
  export function sole(side: AutoMovieHumanSide, { x, z }: IPlace, turn: number, span: ISpan, on: IAutoMovieFrameReference = onPart("ground", "top")): IContact {
    return { a: shifted(on, { x, z }, turnedBy("y", turn)), b: onPart("a", `${side}Sole`), hold: { ...PLACED, turnX: some(30), turnY: some(35), turnZ: some(15) }, ...span };
  }

  /** Left is out to `+X` for somebody who faces `+Z`. */
  export function out(side: AutoMovieHumanSide): number {
    return side === "left" ? 1 : -1;
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const OTHER = { left: "right", right: "left" } as const;
const ZERO = { type: "held", value: 0 } as const;
const KEPT = { type: "kept", at: STAGE_START } as const;
const some = (degrees: number) => ({ type: "bounded", least: -degrees, most: degrees }) as const;
const PLACED: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO };

/** Seconds before the first foot of a skill leaves, and of the stand at the end. */
const READY: number = 0.3;
const RESTS: number = 0.4;
