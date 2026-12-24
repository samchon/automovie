import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { turnedBy } from "../../../internal/test/staging/turnedBy";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "./beat";
import { promised } from "./promised";
import type { stanceWay } from "./stanceWay";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/** The way of the feet and the hips of any person through a dance, with one footfall at each stated moment. */
export namespace danceWay {
  /** Metres to the left and ahead of where it was at the begin, and degrees to the left, in the axes that the person then had. */
  export type IPlace = stanceWay.IFoot;

  /** One footfall. */
  export interface IStep {
    /** Its name, which is the moment at which the foot comes down. The foot leaves at `off <name>`. */
    readonly name: string;

    /** Seconds from the begin of the act. */
    readonly at: number;
    readonly side: AutoMovieHumanSide;

    /** Where the foot comes to. */
    readonly foot: IPlace;

    /** Where the hips are then. Between both feet when absent. */
    readonly hips?: IPlace;

    /** Metres by which the hips are higher than in a stand, negative when lower. Two centimetres lower when absent. */
    readonly rises?: number;

    /** Whether only the ball of the foot comes down. */
    readonly ball?: boolean;
  }

  /** A dance of steps. */
  export interface ISteps {
    /** The person `a` when absent. */
    readonly person?: string;

    /** `dances` when absent. */
    readonly id?: string;

    /** The begin of the staging when absent. */
    readonly from?: IAutoMovieInstantReference;

    /**
     * The footfalls in order.
     *
     * @minItems 1
     */
    readonly steps: readonly [IStep, ...IStep[]];

    /** Metres by which a foot is lifted on its way. Three centimetres when absent. */
    readonly lift?: number;

    /** Seconds from the last footfall to a quiet stand, the moment `stood`. `null`, the body stays as the last step leaves it. */
    readonly closes?: number | null;
  }

  /** Step by step, each foot stays where it came down until its next step. */
  export function steps({ person = "a", id = "dances", from = STAGE_START, steps: falls, lift = 0.03, closes = 0.4 }: ISteps): IAutoMovieStagingGroup {
    const near = nearOf(person, falls);
    /** Seconds in the air before a footfall. */
    const airs = (index: number): number => Math.min(LONGEST, SHARE * (falls[index]!.at - (falls[index - 1]?.at ?? 0)));
    const [first, ...others] = falls.flatMap(({ name, at: comes, side }, index) => {
      const [before, last]: readonly [IPlace, number] = [near.foot(side, index), falls[index - 1]?.at ?? 0];
      const to: IPlace = falls[index]!.foot;
      const half: number = airs(index) / 2;
      return [
        beat(`off ${name}`, comes - 2 * half - last, index === 0 ? { root: near.over(OTHER[side], { ...near.hips(0), rises: -0.02 }), sets: "begin" } : {}),
        beat(`mid ${name}`, half, {
          sets: `off ${name}`,
          named: [{ frame: onPart(person, `${side}Sole`), in: facing(held(onPart(person, `${side}Sole`), STAGE_START)), place: { x: between(before.x, to.x), y: lift, z: between(before.z, to.z) }, spread: { distance: 0.04, angle: 25 } }],
        }),
        beat(name, half, { root: near.over(side, near.hips(index + 1)) }),
      ];
    });
    return AutoMovieMotionPassage.course({
      id, location: here(), from,
      beats: [first!, ...others, ...(closes === null ? [] : [beat("stood", closes, { root: near.over(null, { ...near.hips(falls.length), rises: 0 }) })])],
      balanced: [{ bodies: [person], from: "begin", to: `off ${falls[0].name}` }, ...(closes === null ? [] : [{ bodies: [person] as const, from: "stood", to: null }])],
      contacts: SIDES.flatMap((side): readonly IContact[] => {
        const own = falls.flatMap(({ side: foot, name, ball = false }, index) => (foot === side ? [{ name, ball, index }] : []));
        const leaves = (order: number): string | null => (own[order] === undefined ? null : `off ${own[order]!.name}`);
        return [
          ...PARTS.map((part) => touches(person, `${side}${part}`, {}, { from: "begin", to: leaves(0), sets: null })),
          ...own.flatMap(({ name, ball, index }, order): readonly IContact[] => [
            touches(person, ball ? `${side}ToePads` : `${side}Sole`, near.foot(side, index + 1), { from: name, to: leaves(order + 1), sets: null }),
            // A heel that was up comes down at the end.
            ...(ball && leaves(order + 1) === null && closes !== null ? [touches(person, `${side}Heel`, near.foot(side, index + 1), { from: "stood", to: null, sets: name })] : []),
          ]),
        ];
      }),
    });
  }

  /** Every foot has gone as far with each step as the places say. */
  export function falls({ person = "a", id = "dances", steps: all }: Pick<ISteps, "person" | "id" | "steps">): readonly IAutoMovieStagingStatement[] {
    const near = nearOf(person, all);
    return all.map(({ name, side }, index) => {
      const pads = onPart(person, `${side}ToePads`);
      const [before, after] = [padsOf(near.foot(side, index)), padsOf(near.foot(side, index + 1))];
      const far: number = Math.hypot(after.x - before.x, after.z - before.z);
      return promised(`the ${side} foot of ${person} has come down at ${name}`, here(), at(`${id}/${name}`), { type: "distance", from: held(pads, at(`${id}/off ${name}`)), to: pads }, { least: Math.max(0, far - 0.04), most: far + 0.04 });
    });
  }

  /** Where a foot is when the body has gone to a place and stands there as at the begin. */
  export function footAt(side: AutoMovieHumanSide, { x = 0, z = 0, turn = 0 }: IPlace): IPlace {
    const rests = { x: side === "left" ? 0.1 : -0.1, z: 0.04 };
    const turned = roundOf(rests, turn);
    return { x: x + turned.x - rests.x, z: z + turned.z - rests.z, turn };
  }

  /** A place turned to the left about the upright through the origin. */
  export function roundOf({ x = 0, z = 0 }: Omit<IPlace, "turn">, degrees: number): { readonly x: number; readonly z: number } {
    const [cosine, sine] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
    return { x: x * cosine + z * sine, z: z * cosine - x * sine };
  }

  /** Both feet stay and the hips go somewhere on each beat, the moments `beat1` and so on, with `up1` and so on half a beat later. */
  export interface ISway {
    /** Seconds until the first beat, and from one beat to the next. */
    readonly opens: number;
    readonly seconds: number;
    readonly count: number;

    /** Metres to the left on the beats with odd numbers, and to the right on the others. */
    readonly aside?: number;

    /** Metres by which the hips are lower on a beat. */
    readonly sinks?: number;

    /** Parts of the feet that do not touch, such as toes that tap. */
    readonly free?: readonly string[];
  }

  /** The person `a` dances on both feet: the act `dances`, which ends in the moment `stood`. */
  export function sways({ opens, seconds, count, aside = 0, sinks = 0, free = [] }: ISway): IAutoMovieStagingGroup {
    const hips = (x: number, y: number) => ({ root: placed("a", { x, y, z: 0 }, 0) });
    return AutoMovieMotionPassage.course({
      id: "dances", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: null }],
      beats: [
        beat("still", opens / 2, { root: placed("a", { x: 0, y: 0, z: 0 }, 0), sets: "begin" }),
        ...Array.from({ length: count }, (_, index) => {
          const x: number = index % 2 === 0 ? aside : -aside;
          return [beat(`beat${index + 1}`, index === 0 ? opens / 2 : seconds / 2, hips(x, -sinks)), beat(`up${index + 1}`, seconds / 2, hips(aside === 0 || index === count - 1 ? 0 : 0.2 * x, 0))];
        }).flat(),
        beat("stood", 0.4, hips(0, 0)),
      ],
      contacts: SIDES.flatMap((side) => PARTS.map((part) => `${side}${part}`)).filter((part) => !free.includes(part)).map((part) => touches("a", part, {}, { from: "begin", to: null, sets: null })),
    });
  }

  /** The hips have gone from side to side between the beats. */
  export function swayed({ count, aside = 0 }: Pick<ISway, "count" | "aside">): readonly IAutoMovieStagingStatement[] {
    const hips = onPart("a", "hips");
    return Array.from({ length: count - 1 }, (_, index) => {
      const n: number = index + 2;
      return promised(`the hips have changed sides at beat ${n}`, here(), at(`dances/beat${n}`), { type: "distance", from: held(hips, at(`dances/beat${n - 1}`)), to: hips, along: { x: 1, y: 0, z: 0 } }, (n % 2 === 0) === aside > 0 ? { most: -Math.abs(aside) } : { least: Math.abs(aside) });
    });
  }
}

/** Where feet and hips are after so many footfalls. */
function nearOf(person: string, falls: readonly danceWay.IStep[]) {
  const foot = (side: AutoMovieHumanSide, count: number): danceWay.IPlace => falls.slice(0, count).filter((step) => step.side === side).at(-1)?.foot ?? {};
  const hips = (count: number): danceWay.IPlace & { readonly rises: number } => {
    const [left, right] = [foot("left", count), foot("right", count)];
    const { hips: stated, rises = -0.02 } = falls[count - 1] ?? {};
    return { ...(stated ?? { x: between(left.x, right.x), z: between(left.z, right.z), turn: between(left.turn, right.turn) }), rises };
  };
  /** The hips a little over one foot, or over neither. */
  const over = (side: AutoMovieHumanSide | null, { x = 0, z = 0, turn = 0, rises }: ReturnType<typeof hips>): IAutoMovieMotionPlacing => {
    const beside = danceWay.roundOf({ x: side === null ? 0 : side === "left" ? 0.05 : -0.05 }, turn);
    return placed(person, { x: x + beside.x, y: rises, z: z + beside.z }, turn);
  };
  return { foot, hips, over };
}

function placed(person: string, place: Required<Omit<stanceWay.IFoot, "turn">> & { readonly y: number }, turn: number): IAutoMovieMotionPlacing {
  return { frame: onPart(person), in: held(onPart(person), STAGE_START), place, facing: turn, spread: { distance: 0.05, angle: 12 } };
}

/** A part of a sole on the ground where it is when the whole sole has gone to a place. */
function touches(person: string, part: string, { x = 0, z = 0, turn = 0 }: danceWay.IPlace, span: Pick<IContact, "from" | "to" | "sets">): IContact {
  const site = onPart(person, part);
  const ahead: number = aheadOf(part);
  const turned = danceWay.roundOf({ z: ahead }, turn);
  // The normal of a sole looks down, so its axes run and turn the other way round.
  return { a: facing(shifted(held(site, STAGE_START), { x: -x - turned.x, z: z + turned.z - ahead }, turnedBy("y", -turn))), b: site, hold: part.endsWith("Sole") ? FLAT : TILTS, ...span };
}

/** Metres to the left and ahead of the balls of a foot from the middle of its sole at the begin. */
function padsOf({ x = 0, z = 0, turn = 0 }: danceWay.IPlace): { readonly x: number; readonly z: number } {
  const turned = danceWay.roundOf({ z: aheadOf("ToePads") }, turn);
  return { x: x + turned.x, z: z + turned.z };
}

/** Metres from the middle of a sole to one of its parts. */
function aheadOf(part: string): number {
  return part.endsWith("ToePads") ? 0.09 : part.endsWith("Heel") ? -0.09 : 0;
}

function between(a: number = 0, b: number = 0): number {
  return (a + b) / 2;
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const OTHER = { left: "right", right: "left" } as const;
const PARTS = ["Heel", "ToePads"] as const;

/** Share of the time between two footfalls for which the foot is in the air, and the most seconds of it. */
const SHARE: number = 0.85;
const LONGEST: number = 0.35;

const ZERO = { type: "held", value: 0 } as const;
const some = (degrees: number) => ({ type: "bounded", least: -degrees, most: degrees }) as const;
const FLAT: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: some(8), turnY: some(8), turnZ: some(8) };
const TILTS: IAutoMovieDirections = { ...FLAT, turnX: { type: "open" }, turnY: some(12) };
