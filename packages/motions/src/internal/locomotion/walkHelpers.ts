import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
  IAutoMovieStagingCoursePoints,
} from "@automovie/interface";

import { LEVEL } from "../statement/LEVEL";
import { ORIGIN } from "../statement/ORIGIN";
import { at } from "../statement/at";
import { bodyOf } from "../statement/bodyOf";
import { facing } from "../statement/facing";
import { gone } from "../statement/gone";
import { held } from "../statement/held";
import { leaning } from "../statement/leaning";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import { HANGING } from "../whole-body/HANGING";
import { SIDES } from "../whole-body/SIDES";
import { armBends } from "../whole-body/armBends";
import { beat } from "../whole-body/beat";
import { foothold as treads } from "../whole-body/foothold";
import { limbsOf } from "../whole-body/limbsOf";
import { otherOf } from "../whole-body/otherOf";
import { outOf } from "../whole-body/outOf";
import { spreadsOf } from "../whole-body/spreadsOf";
import { standsOn } from "../whole-body/standsOn";
import type { IAutoMovieMotionBend } from "../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionWalk } from "../../templates/locomotion/walking/AutoMovieMotionWalk";

type IBeat = AutoMovieMotionPassage.ICourse.IBeat;
type IContact = AutoMovieMotionPassage.ICourse.IContact;

/** Internal builders for {@link AutoMovieMotionWalk}. */
export namespace walkHelpers {
  /** What a course takes of a walk. */
  export interface IParts {
    /** The last one is the last landing, or `settled` where the walk states seconds for it. */
    readonly beats: readonly IBeat[];

    /** All feet, the last ones until a beat or to the end, each foot alike or by its side. */
    readonly contacts: (to: string | null | Readonly<Record<AutoMovieBodySide, string | null>>) => readonly IContact[];

    /** Where the hips are over the last footfalls, so many legs up. */
    readonly hips: (y: number) => IAutoMovieMotionPlacing;
    readonly balanced: AutoMovieMotionPassage.ICourse["balanced"];
  }

  /** Joint-space warm-start of a leg over one cycle pass, in degrees. */
  export interface ILimb {
    /** Knee flexion in mid-swing. */
    readonly swing: number;

    /** Knee flexion at landing and lift-off. */
    readonly stance: number;

    /** Seconds over which the base takes over from the pose before. Half a step when absent. */
    readonly ramp?: number;
  }

  /** Even steps ahead or back, for an act that takes the steps of whoever carries, pushes or leads something. */
  export interface ICycle extends AutoMovieMotionWalk.IStood, Pick<AutoMovieMotionWalk.IWalk, "body" | "by" | "seconds" | "hold">, Partial<Pick<AutoMovieMotionWalk.IWalk, "shared" | "on">> {
    /** How far ahead of the other foot each one lands, negative for a way back. */
    readonly step: number;

    /**
     * Number of steps.
     *
     * @minimum 2
     * @multipleOf 2
     */
    readonly count: number;

    /** Id of the moment at which the steps begin, as it is named beside the act that takes them, such as `walks/begin`. */
    readonly begins: string;

    /** Id of the moment at which they end, such as `walks/end`. */
    readonly stops: string;

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieBodySide;

    /** Legs by which the hips are higher on the way, negative when lower. -0.035 when absent. */
    readonly lowers?: number;

    /** Metres by which a foot goes straight up before it swings and comes straight down. */
    readonly lifts: number;

    /** Authored joint-space warm-start of each leg over one pass, in degrees. Omitted or `null`, the compiler solves the legs from the foot contacts alone. */
    readonly limb?: ILimb | null;
  }

  /** A flight of stairs before somebody, metres of the scene. */
  export interface IStairs {
    readonly count: number;
    readonly riser: number;
    readonly tread: number;

    /** Metres ahead from the middle of the soles to the first nosing. */
    readonly front: number;

    /** Whether the way goes down from the landing. */
    readonly down?: boolean;

    /** Whether both feet come to each tread. One foot does when absent, and the other one closes up on the last. */
    readonly each?: boolean;

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieBodySide;
  }

  /** One leg of a way over the floor, with its stated count of steps. */
  export interface ILeg extends AutoMovieMotionWalk.IPlace {
    /**
     * Number of steps along this leg from the corner before it.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly steps: number;

    /**
     * Steps on the spot to turn into this leg before setting out on it. 0 when absent.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly turns?: number;
  }

  /** A way over the floor. */
  export interface IWay {
    /** Legs in order behind the begin. */
    readonly legs: readonly [ILeg, ...ILeg[]];

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieBodySide;

    /** Degrees to which the person faces when a leg states no `turn`. Previous heading (0 at the begin) when absent. */
    readonly faces?: number;

    /** Turn on the spot at the end: degrees to face and number of turning steps. Absent, none. */
    readonly ends?: { readonly degrees: number; readonly steps: number };

    /** Whether the second foot closes up to the first one each time, as in a way to the side. */
    readonly closes?: boolean;
  }

  export const LOAD: number = 0.35;
  export const SHARED: number = 0.22;

  /** The beats and the contacts of a walk. */
  export function parts({ body: person, stood: stoodAt, steps, by, seconds, still = 0.3, settles, on, hold: holds, toes = 0, lifts, passes = 0, loads, shared, lowers, bobs = 0.02, sinks = 0, leans = 0, arms, trunk = null, carries = [] }: AutoMovieMotionWalk.IWalk & AutoMovieMotionWalk.IStood): IParts {
    const limbs = limbsOf(person);
    const spreads = spreadsOf(person);
    const { massOver } = standsOn({ body: person, stood: stoodAt });
    const leg = limbs.leg;
    const stancePivot: IAutoMovieFrameReference = {
      type: "aligned",
      place: { type: "between", members: [{ frame: held(onPart(person, "leftSole"), stoodAt), weight: 1 }, { frame: held(onPart(person, "rightSole"), stoodAt), weight: 1 }] },
      attitude: held(onPart(person), stoodAt),
    };
    const anyChest: boolean = (trunk?.chest ?? 0) !== 0 || steps.some((step) => (step.trunk?.chest ?? 0) !== 0);
    const treadsOf = (value: AutoMovieMotionWalk.IWalk["on"] | undefined): readonly AutoMovieMotionWalk.ITread[] | undefined => (typeof value === "string" ? [{ part: value }] : value);
    const stated: readonly AutoMovieMotionWalk.ITread[] = treadsOf(on)!;
    /** What of a foot is led through the air: the one part that bears, or the whole sole. */
    const led: AutoMovieMotionWalk.ISolePart = stated?.length === 1 ? stated[0]!.part : "Sole";
    /** The moments at which the first step begins and the person stands again. */
    const [begun, landed] = [still === 0 ? "begin" : "still", `land${steps.length}`];
    const over: string = settles === undefined ? landed : "settled";
    /** A place of the way from where a frame was at the begin. */
    const wayFrom = (frame: IAutoMovieFrameReference, { x, y, z }: Omit<Required<AutoMovieMotionWalk.IPlace>, "turn">): IAutoMovieFrameReference => shifted(frame, limbs.ways(by, { x, y, z }));
    // Index the landings once. A run of steps on one side must leave the other
    // foot where it stood, however often beats and contacts ask for it.
    const landings = (side: AutoMovieBodySide) => {
      const previous = new Int32Array(steps.length + 1);
      const next = new Int32Array(steps.length + 1);
      for (let i = 0; i < steps.length; ++i) {
        const last: number = previous[i]!;
        if (steps[i]!.side === side) {
          previous[i + 1] = i + 1;
          next[last] = i + 1;
        } else previous[i + 1] = last;
      }
      return { previous, next };
    };
    const feet = { left: landings("left"), right: landings("right") };
    /** Where a foot stands after so many steps, or its original place. */
    const stood = (side: AutoMovieBodySide, after: number): Required<AutoMovieMotionWalk.IPlace> => {
      const index: number = feet[side].previous[after]!;
      const { x = 0, y = 0, z = 0, turn = 0 } = steps[index - 1] ?? {};
      return { x, y, z, turn };
    };
    const between = (a: Required<AutoMovieMotionWalk.IPlace>, b: Required<AutoMovieMotionWalk.IPlace>, share: number): Required<AutoMovieMotionWalk.IPlace> => {
      const mixed = (from: number, to: number): number => from + (to - from) * share;
      return { x: mixed(a.x, b.x), y: mixed(a.y, b.y), z: mixed(a.z, b.z), turn: mixed(a.turn, b.turn) };
    };
    /** The parts of a sole that bear after so many steps. Before the first one both feet stand as it asks for. */
    const treadsOn = (after: number): readonly AutoMovieMotionWalk.ITread[] => {
      const step: AutoMovieMotionWalk.IStep | undefined = steps[Math.max(after, 1) - 1];
      return treadsOf(step?.on) ?? stated;
    };
    /** A place of the way that looks where the way goes there. */
    const turnedTo = (frame: IAutoMovieFrameReference, place: Required<AutoMovieMotionWalk.IPlace>): IAutoMovieFrameReference =>
      (place.turn === 0 ? wayFrom(frame, place) : shifted(wayFrom(frame, place), undefined, leaning({ yaw: place.turn })));
    /** The hips over a place, with a share of what they sink and turned to the left. Without a height the feet decide it. */
    const root = (place: Required<AutoMovieMotionWalk.IPlace>, lower: number | undefined, sunk: number, left: number = 0): IAutoMovieMotionPlacing => ({
      frame: onPart(person), in: turnedTo(held(onPart(person), stoodAt), { ...place, y: place.y - sunk * sinks }), place: { x: 0, ...(lower === undefined ? {} : { y: leg(lower) }), z: 0 }, facing: left, spread: spreads.hips,
    });
    /** Hips facing the way, with only an optional chosen height so the bearing sole decides where they sit. */
    const facingAt = (place: Required<AutoMovieMotionWalk.IPlace>, lower: number | undefined, sunk: number): IAutoMovieMotionPlacing => ({
      frame: onPart(person), in: turnedTo(held(onPart(person), stoodAt), { ...place, y: place.y - sunk * sinks }), ...(lower === undefined ? {} : { place: { y: leg(lower) } }), facing: 0, spread: spreads.hips,
    });
    /** The chest, whose place only a lean states and whose turn only one against the legs. */
    const chest = (place: Required<AutoMovieMotionWalk.IPlace>, left: number = 0, turns: boolean = anyChest): readonly IAutoMovieMotionPlacing[] => (leans === 0 && !turns ? [] : [{
      frame: onPart(person, "chest"), in: turnedTo(held(onPart(person, "chest"), stoodAt), place),
      ...(leans === 0 ? {} : { place: limbs.legs({ x: 0, z: leans }) }), ...(!turns ? {} : { facing: left }), spread: spreads.chest,
    }]);
    /** Where the person stands the chest is over the hips again, if it has turned. */
    const straight = (place: Required<AutoMovieMotionWalk.IPlace>): readonly IAutoMovieMotionPlacing[] => (!anyChest ? [] : chest(place, 0, true));
    const middle = (after: number): Required<AutoMovieMotionWalk.IPlace> => between(stood("left", after), stood("right", after), 0.5);
    const hanging: readonly IAutoMovieMotionBend[] = arms === null ? [] : SIDES.flatMap((side) => armBends({ body: person, side }, HANGING));
    const hands = (landed: AutoMovieBodySide, last: boolean): readonly IAutoMovieMotionPlacing[] => (arms === null || last ? [] : SIDES.map((side) => {
      const { swings, out } = arms;
      const z: number = 0.07 + (side === landed ? -0.8 * swings : swings);
      // The arm hangs as low as it likes.
      return { frame: onPart(person, `${side}Palm`), in: onPart(person), place: limbs.arms({ x: out * outOf(side), z }), spread: spreads.hand };
    }));
    const raised = (side: AutoMovieBodySide, leaves: Required<AutoMovieMotionWalk.IPlace>, to: Required<AutoMovieMotionWalk.IPlace>, up: number): IAutoMovieMotionPlacing => {
      const [sole, half] = [onPart(person, `${side}${led}`), between(leaves, to, 0.5)];
      const targetPivot: IAutoMovieFrameReference = shifted(
        wayFrom(stancePivot, { ...half, y: Math.max(leaves.y, to.y) }),
        undefined,
        half.turn === 0 ? undefined : leaning({ yaw: half.turn }),
      );
      const carried: IAutoMovieFrameReference = {
        type: "carried", frame: facing(held(sole, stoodAt)), from: stancePivot, to: targetPivot,
      };
      return {
        frame: sole, in: { type: "aligned", place: carried, attitude: targetPivot },
        place: { x: passes === 0 ? 0 : leg(passes * outOf(side)), y: leg(up), z: 0 }, spread: spreads.sole,
      };
    };
    const beats = steps.flatMap(({ side, seconds: own = seconds, waits = 0, lifts: up = lifts, trunk: ownTrunk }, before): readonly IBeat[] => {
      const [index, last] = [before + 1, before + 1 === steps.length];
      const [leaves, to] = [stood(side, before), stood(side, index)];
      const [left, comes] = [middle(before), middle(index)];
      const swings: number = ((1 - shared) * own) / 2;
      const [half, higher] = lowers === undefined ? [undefined, undefined] : [lowers / 2, lowers + bobs];
      const staysOver = massOver({ [`${otherOf(side)}Sole`]: 1 }, carries);
      const stepTrunk: AutoMovieMotionWalk.ITrunk | null = ownTrunk !== undefined ? ownTrunk : trunk;
      const { pelvis, chest: shoulders } = (last && settles === undefined) || stepTrunk === null ? { pelvis: 0, chest: 0 } : stepTrunk;
      // A turn of nothing is added to 0, since a declaration has no -0 as JSON.
      const sign: number = outOf(side);
      const endArms: readonly IAutoMovieMotionBend[] = last ? hanging : [];
      return [
        // From standing the weight goes over the foot that stays before the other one leaves.
        beat(`off${index}`, (index === 1 ? loads : shared * own) + waits, index === 1 ? { root: facingAt(left, half, 0.5), named: [staysOver], sets: begun } : waits > 0 ? { root: facingAt(left, lowers, 1), named: [staysOver, ...straight(left)], ...(hanging.length === 0 ? {} : { bends: hanging }) } : {}),
        beat(`mid${index}`, swings, { root: root(between(left, comes, 0.5), higher, 1), named: [raised(side, leaves, to, up), ...chest(between(left, comes, 0.5))] }),
        beat(`land${index}`, swings, { root: last && settles === undefined && led !== "ToePads" ? root(comes, 0, 0) : root(comes, lowers, 1, 0 - sign * pelvis), named: [...chest(comes, 0 + sign * shoulders, anyChest), ...hands(side, last)], ...(endArms.length === 0 ? {} : { bends: endArms }) }),
      ];
    });
    /** The step with which a foot leaves again, 0 where it stays. */
    const next = (side: AutoMovieBodySide, after: number): number => feet[side].next[after]!;
    /** What bears of a foot between a step that brought it there, 0 for the begin, and its leaving. */
    const stands = (side: AutoMovieBodySide, after: number, leaves: string | null): readonly IContact[] => {
      const [{ turn, ...place }, step] = [stood(side, after), steps[after - 1]];
      const goes = { ...limbs.ways(by, place), turn, ...(step === undefined ? {} : { toes: outOf(side) * toes, slope: step.slope ?? 0 }) };
      const lands: string = after === 0 ? "begin" : `land${after}`;
      const follows: AutoMovieBodySide | undefined = steps[after]?.side;
      const bearing = ({ part, bears, hold = holds ?? (part === "Sole" ? treads.WALKED : undefined) }: AutoMovieMotionWalk.ITread): readonly IContact[] => {
        const down = (from: string, to: string | null, sets: string | null = null): IContact =>
          treads({ body: person, stood: stoodAt, part: `${side}${part}`, goes, about: "body", ...(hold === undefined ? {} : { hold }), span: { from, to, sets } });
        /** Once the person stands again. */
        const rests = (): IContact => down(over, leaves, over === landed ? null : landed);
        switch (bears) {
          case undefined: return [down(lands, leaves)];
          case "first": return [down(lands, next(side, after) === 0 || follows === side ? leaves : `land${after + 1}`)];
          case "last": return [after === 0 || follows === side ? down(lands, leaves) : follows === undefined ? rests() : down(`off${after + 1}`, leaves, lands)];
          case "still": return [...(after === 0 ? [down(lands, "off1")] : []), ...(next(side, after) > 0 ? [] : [rests()])];
        }
      };
      return treadsOn(after).flatMap(bearing);
    };
    return {
      beats: [...(still === 0 ? [] : [beat("still", still)]), ...beats, ...(settles === undefined ? [] : [beat("settled", settles, { root: root(middle(steps.length), 0, 0), named: straight(middle(steps.length)) })])],
      contacts: (to) => {
        const until = (side: AutoMovieBodySide, after: number): string | null => (next(side, after) > 0 ? `off${next(side, after)}` : to === null || typeof to === "string" ? to : to[side]);
        return [
          ...SIDES.flatMap((side) => stands(side, 0, until(side, 0))),
          ...steps.flatMap(({ side }, before) => stands(side, before + 1, until(side, before + 1))),
        ];
      },
      hips: (y) => root(middle(steps.length), y, 0), balanced: [{ bodies: [bodyOf.id(person), ...carries], from: "begin", to: still === 0 ? "off1" : "still" }, { bodies: [bodyOf.id(person), ...carries], from: over, to: null }],
    };
  }

  /** A whole foot where somebody stands who has gone to a place and turned there. */
  export function foothold(
    side: AutoMovieBodySide, { turn, ...place }: AutoMovieMotionWalk.IPlace, span: Pick<IContact, "from" | "to" | "sets">,
    { by, body, stood }: Pick<AutoMovieMotionWalk.IWalk, "by" | "body"> & AutoMovieMotionWalk.IStood,
  ): IContact {
    return treads({ body, stood, part: `${side}Sole`, goes: { ...limbsOf(body).ways(by, place), turn }, about: "body", hold: treads.WALKED, span });
  }

  /**
   * The same step again and again, by a person who has stood until then. Foot number `n`, counted
   * from 1, lands `n` steps ahead, and both feet stay where they came to until the staging ends,
   * one step apart. It lasts one step longer than their number, and nothing turns the trunk, since
   * the hands of such an act are on what it moves.
   */
  export function cycle({ body, stood, by, step, count, seconds, begins, stops, first = "right", shared = SHARED, on = ROLLS, hold: holds, lowers = -0.035, lifts, limb }: ICycle): Omit<AutoMovieMotionPassage.ISteps, keyof IAutoMovieMotionStart> {
    const limbs = limbsOf(body);
    const spreads = spreadsOf(body);
    const root: IAutoMovieFrameReference = held(onPart(body), stood);
    const treaded: readonly AutoMovieMotionWalk.ITread[] = typeof on === "string" ? [{ part: on }] : on;
    /** A part of a sole on the ground, so many steps ahead of where it stood. */
    const down = (side: AutoMovieBodySide, { part, hold = holds ?? (part === "Sole" ? treads.WALKED : undefined) }: AutoMovieMotionWalk.ITread, gone: number): Pick<IContact, "a" | "b" | "hold"> => {
      const { a, b, hold: kept } = treads({ body, stood, part: `${side}${part}`, goes: limbs.ways(by, { z: gone * step }), ...(hold === undefined ? {} : { hold }), span: { from: "begin", to: null, sets: null } });
      return { a, b, hold: kept };
    };
    /** The share of a pass at which a foot lands. It leaves at the end of the pass, and the other one is half a pass later. */
    const lands: number = (1 - shared) / 2;
    const kneeBase = (side: AutoMovieBodySide): AutoMovieMotionPassage.ISteps.ILimb | null => {
      if (limb === null || limb === undefined) return null;
      const knee: string = bodyOf.part(body, `${side}LowerLeg`);
      const atKnee = (share: number, value: number): AutoMovieMotionPassage.ISteps.ILimb.IKey =>
        ({ share, values: [{ of: knee, axis: "flexion", value }] });
      return {
        body: bodyOf.id(body),
        pace: { type: "eased" },
        ramp: limb.ramp ?? seconds / 2,
        keys: [atKnee(0, limb.stance), atKnee(lands / 2, limb.swing), atKnee(lands, limb.stance), atKnee(1, limb.stance)],
      };
    };
    const foot = (side: AutoMovieBodySide, phase: number, gone: number): AutoMovieMotionPassage.ISteps.IEnd => {
      const [heel, ...others] = treaded.filter(({ bears }) => bears !== "still").map((tread): AutoMovieMotionPassage.ISteps.IStand => {
        const [late, early] = [tread.bears === "last", tread.bears === "first"];
        // Only what lands first comes from above, and only what leaves last goes up.
        return { ...down(side, tread, gone), from: late ? 0.5 : lands, to: early ? 0.5 + lands : 1, begin: { over: 0, ...(late ? {} : { clear: lifts }) }, end: { over: 0, ...(early ? {} : { clear: lifts }) } };
      });
      return { id: side, phase, contacts: [heel!, ...others], hangs: false, limb: kneeBase(side) };
    };
    const other: AutoMovieBodySide = otherOf(first);
    const point = (steps: number): IAutoMovieStagingCoursePoints.IPoint => ({ place: ORIGIN, shift: { x: 0, y: limbs.leg(lowers), ...limbs.ways(by, { z: steps * step }) } });
    // The hips begin as high as they stand, and have sunk by the time they are between both feet.
    const lowered: readonly IAutoMovieStagingCoursePoints.IPoint[] = [{ place: ORIGIN }, point(0.5), point(1), point(count - 0.5)];
    return {
      // The first swing of each foot sets out from its stand beside the passes.
      ends: [foot(first, 0, 1), foot(other, 0.5, 2)], period: { least: 2 * seconds, most: 2 * seconds }, count: count / 2,
      shift: { in: gone.axes(onPart(body)), by: { position: ORIGIN, rotation: LEVEL }, shift: limbs.ways(by, { z: 2 * step }) },
      beside: treaded.flatMap((tread): readonly AutoMovieMotionPassage.IContact[] => {
        const early: boolean = tread.bears === "first";
        // What leaves first leaves the foot that stays as the other one lands, and stays down after the last landing.
        const leaves: number = tread.bears === "still" ? LEAVES : early ? (1 - shared) * seconds : seconds + LEAVES;
        const rests: number = early ? shared * seconds : 0;
        return [
          { ...down(first, tread, 0), from: at(begins), to: at(begins, LEAVES) }, { ...down(other, tread, 0), from: at(begins), to: at(begins, leaves) },
          { ...down(first, tread, count - 1), from: at(stops, -seconds - rests), to: null }, { ...down(other, tread, count), from: at(stops, -rests), to: null },
        ];
      }),
      carrier: {
        course: { type: "points", frame: onPart(body), in: root, attitude: { type: "keyed", keys: [{ at: at(begins), rotation: LEVEL }] }, points: lowered },
        pace: { type: "eased" }, tolerance: { distance: spreads.sole.distance, angle: 5 },
      },
      balanced: [],
    };
  }

  /** Seconds from the begin to a landing on a mark, the last one when no number is stated. */
  export function marksLast({ marks, seconds, shared = SHARED }: Pick<AutoMovieMotionWalk.IMarks, "seconds" | "shared"> & { readonly marks: readonly Pick<AutoMovieMotionWalk.IMark, "waits">[] }, count: number = marks.length): number {
    return marks.slice(0, count).reduce((sum, { waits }, index) => sum + (waits ?? (index === 0 ? LOAD : shared * seconds)) + (1 - shared) * seconds, 0);
  }

  /** The steps over a flight of stairs, with the middle of a sole over the middle of each tread, and how the body goes with them. */
  export function stairs({ count, riser, tread, front, down = false, each = false, first = "right" }: IStairs): Pick<AutoMovieMotionWalk.IWalk, "steps" | "by" | "seconds" | "on" | "lifts" | "leans"> {
    const stairTreads = Array.from({ length: count }, (_, index) => ({ y: (down ? -1 : 1) * (index + 1) * riser, z: front + (index + 0.5) * tread }));
    const places = each ? stairTreads.flatMap((place) => [place, place]) : [...stairTreads, stairTreads.at(-1)!];
    return {
      steps: places.map((place, index) => ({ ...place, side: (index % 2 === 0) === (first === "left") ? "left" as const : "right" as const })),
      by: "scene", seconds: 0.85, on: "Sole", lifts: 0.055, leans: down ? 0 : 0.055,
    };
  }

  /** Seconds from the begin to the last landing. */
  export function lasts({ steps, seconds, still = 0.3, loads = LOAD, shared = SHARED }: Pick<AutoMovieMotionWalk.IWalk, "steps" | "seconds" | "still"> & Partial<Pick<AutoMovieMotionWalk.IWalk, "loads" | "shared">>): number {
    return steps.reduce((sum, { seconds: own = seconds, waits = 0 }, index) => sum + waits + (index === 0 ? loads + (1 - shared) * own : own), still);
  }

  /** Where the hips are at the end: over the middle of both feet. */
  export function ends(steps: readonly AutoMovieMotionWalk.IStep[]): Required<AutoMovieMotionWalk.IPlace> {
    const { side, ...last } = steps.at(-1)!;
    const other: AutoMovieMotionWalk.IPlace = [...steps].reverse().find((step) => step.side !== side) ?? {};
    const mean = (of: keyof AutoMovieMotionWalk.IPlace): number => ((last[of] ?? 0) + (other[of] ?? 0)) / 2;
    return { x: mean("x"), y: mean("y"), z: mean("z"), turn: mean("turn") };
  }

  /** Further steps, counted from where the first ones ended and along the same axes. The feet go on in turn. */
  export function then(steps: readonly AutoMovieMotionWalk.IStep[], more: readonly AutoMovieMotionWalk.IStep[]): readonly AutoMovieMotionWalk.IStep[] {
    const { x = 0, y = 0, z = 0, turn = 0, side } = steps.at(-1)!;
    return [...steps, ...more.map((step, index): AutoMovieMotionWalk.IStep => ({
      ...step, x: x + (step.x ?? 0), y: y + (step.y ?? 0), z: z + (step.z ?? 0), turn: turn + (step.turn ?? 0), side: (index % 2 === 0) === (side === "left") ? "right" : "left",
    }))];
  }

  /** Even steps along stated legs, with stated steps on the spot at corners or at the end. */
  export function along({ legs, first = "right", faces, ends: endTurn, closes = false }: IWay): readonly AutoMovieMotionWalk.IStep[] {
    let here: Required<Omit<AutoMovieMotionWalk.IPlace, "y">> = { x: 0, z: 0, turn: 0 };
    const all: Required<Omit<AutoMovieMotionWalk.IPlace, "y">>[] = [];
    for (let legIndex = 0; legIndex < legs.length; ++legIndex) {
      const { x = 0, z = 0, turn, steps: count, turns: spot = 0 } = legs[legIndex]!;
      const heading: number = turn ?? faces ?? here.turn;
      if (spot > 0) {
        if (legIndex > 0 && !closes) all.push(here);
        all.push(...onTheSpot(here, heading, spot));
      }
      const places = Array.from({ length: count }, (_, index) => {
        const share: number = (index + 1) / count;
        return { x: here.x + (x - here.x) * share, z: here.z + (z - here.z) * share, turn: heading };
      });
      all.push(...(closes ? places.flatMap((place) => [place, place]) : places));
      here = places.at(-1)!;
    }
    if (!closes) all.push(here);
    if (endTurn !== undefined) all.push(...onTheSpot(here, endTurn.degrees, endTurn.steps));
    // Turns go on from each other without a jump of a whole one.
    let turned = 0;
    return all.map(({ turn, ...place }, index) => {
      turned += normal(turn - turned);
      return { ...place, turn: turned, side: (index % 2 === 0) === (first === "left") ? "left" : "right" };
    });
  }

  /** Stated steps on the spot through `degrees`, and one that closes. */
  export function turns(degrees: number, count: number, first: AutoMovieBodySide = degrees < 0 ? "right" : "left"): readonly AutoMovieMotionWalk.IStep[] {
    if (count <= 0) return [];
    const each = Array.from({ length: count }, (_, index) => ({ x: 0, z: 0, turn: (degrees * (index + 1)) / count }));
    return [...each, each.at(-1)!].map((place, index) => ({ ...place, side: (index % 2 === 0) === (first === "left") ? "left" : "right" }));
  }

  function onTheSpot(place: Required<Omit<AutoMovieMotionWalk.IPlace, "y">>, turn: number, count: number): readonly Required<Omit<AutoMovieMotionWalk.IPlace, "y">>[] {
    if (count <= 0) return [];
    const whole: number = normal(turn - place.turn);
    const each = Array.from({ length: count }, (_, index) => ({ ...place, turn: place.turn + (whole * (index + 1)) / count }));
    return [...each, each.at(-1)!];
  }
}

const ROLLS: readonly [AutoMovieMotionWalk.ITread, ...AutoMovieMotionWalk.ITread[]] = [{ part: "Heel", bears: "first" }, { part: "ToePads", bears: "last" }];

/** Seconds after which the foot that goes first leaves the ground of even steps. */
const LEAVES: number = 0.05;

/** The same turn in (-180, 180], degrees. */
function normal(degrees: number): number {
  const wrapped: number = (((degrees + 180) % 360) + 360) % 360 - 180;
  return wrapped === -180 ? 180 : wrapped;
}
