import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingBound, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AXES } from "./AXES";
import { armAt } from "./armAt";
import { beat } from "../../../internal/whole-body/beat";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { handAt } from "./handAt";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { setCase } from "./setCase";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * The person `a` jumps off both feet, may turn in the air, and comes down on one foot or both.
 *
 * The act `goes` has the moments `still`, `low`, `takeoff`, `land`, `absorbed` and `stood`, and
 * `closed`, `kept` and `opened` where the body turns.
 */
export namespace airWay {
  /** A jump. */
  export interface IFlight {
    /** Legs by which the hips sink before, 0.22 when absent, and seconds of it. */
    readonly dips?: number;
    readonly sinks?: number;

    /** Metres by which the weight of the body rises in the air. */
    readonly apex: number;

    /** Metres ahead and up to where it lands. */
    readonly ahead?: number;
    readonly up?: number;

    /** Where a sole lands. The ground when absent. */
    readonly on?: (side: AutoMovieHumanSide) => IAutoMovieFrameReference;

    /** The feet that land. Both when absent. */
    readonly feet?: readonly [AutoMovieHumanSide, ...AutoMovieHumanSide[]];

    /** Degrees at the shoulder and at the elbow as `armAt` counts them, in the dip, as the feet leave, in the air and as they land. `null`, the arms hang. */
    readonly arms?: readonly [IArm, IArm, IArm, IArm] | null;

    /** The turn in the air. */
    readonly turns?: ITurned;

    /** Legs by which the hips give after the landing, 0.22 when absent, and seconds until it stands. */
    readonly gives?: number;
    readonly settles?: number;
  }
  export type IArm = readonly [swing: number, elbow: number];

  /** Whole turns between leaving and landing. */
  export interface ITurned {
    readonly axis: IAutoMovieVector3;
    readonly count: number;

    /** Degrees of joints while the body is closed. */
    readonly shape: Readonly<Record<string, number>>;
  }

  /** Seconds up and down again. */
  export function times({ apex, up = 0 }: Pick<IFlight, "apex" | "up">): readonly [rises: number, falls: number] {
    return [Math.sqrt((2 * apex) / GRAVITY), Math.sqrt((2 * (apex - up)) / GRAVITY)];
  }

  /** Seconds from the begin to a quiet stand. */
  export function lasts({ sinks = SINKS, settles = SETTLES, ...flight }: IFlight): number {
    const [rises, falls] = times(flight);
    return STILL + sinks + PUSHES + rises + falls + settles + 0.4;
  }

  /** The jump, and what is promised of every jump. */
  export function goes(flight: IFlight): readonly IAutoMovieStagingStatement[] {
    const { dips = 0.22, sinks = SINKS, apex, ahead = 0, up = 0, on, feet = SIDES, arms = SWINGS, turns, gives = 0.22, settles = SETTLES } = flight;
    const [rises, falls] = times(flight);
    const total: number = rises + falls;
    const free = SIDES.filter((side) => !feet.includes(side));
    /** The hips stand over the foot that landed alone. */
    const over = free.length === 0 ? {} : { x: limbs.stance(free[0] === "right" ? 0.4 : -0.4) };
    /** The same place of the body where it lands. */
    const there = (placing: IAutoMovieMotionPlacing): IAutoMovieMotionPlacing => ({ ...placing, in: shifted(placing.in, { y: up, z: ahead }) });
    const kept: readonly IAutoMovieMotionPlacing[] = free.map((side) => there(footRaised(side, limbs.legs({ y: 0.15, z: -0.17 }))));
    // The feet of a body that turns set out for the ground when it has opened.
    const sets: string = turns === undefined ? "takeoff" : "opened";
    const [closes, keeps, opens] = [0.3 * total, 0.6 * total, 0.78 * total];
    return [
      AutoMovieMotionPassage.course({
        id: "goes", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "low" }, { bodies: ["a"], from: "stood", to: null }],
        beats: [
          beat("still", STILL), beat("low", sinks, { root: setCase.hipsAt(limbs.legs({ y: -dips, z: -0.8 * dips })), named: [setCase.chestAt(limbs.legs({ z: 0.11 - 0.3 * dips }))], sets: "still" }), beat("takeoff", PUSHES),
          ...(turns === undefined ? [beat("land", total)] : [
            beat("closed", closes), beat("kept", keeps - closes), beat("opened", opens - keeps),
            beat("land", total - opens, { turns: { from: "takeoff", frame: onPart("a"), in: { type: "world" }, axis: turns.axis, count: turns.count, hold: propAct.within(12) } }),
          ]),
          beat("absorbed", settles / 2, { root: there(setCase.hipsAt({ ...over, ...limbs.legs({ y: -gives, z: -0.7 * gives }) })), named: [there(setCase.chestAt({ ...over, z: limbs.leg(0.03) })), ...kept], sets: "land" }),
          beat("stood", settles / 2, { root: there(setCase.hipsAt(over)), named: kept }),
        ],
        contacts: [
          ...SIDES.flatMap((side): readonly IContact[] => [footing(`${side}Heel`, {}, { from: "begin", to: "low", sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: "takeoff", sets: null })]),
          // The ball of the foot comes down first, and the heel as the body gives.
          ...feet.flatMap((side): readonly IContact[] => (on === undefined ? [
            footing(`${side}ToePads`, { z: ahead }, { from: "land", to: null, sets }), footing(`${side}Heel`, { z: ahead }, { from: "absorbed", to: null, sets: "land" }),
          ] : [{ a: on(side), b: onPart("a", `${side}Sole`), from: "land", to: null, sets }])),
        ],
      }),
      ...(turns === undefined ? [] : [shown("closes", "takeoff", turns.shape, closes, at("goes/kept")), shown("opens", "kept", Object.fromEntries(Object.keys(turns.shape).map((key) => [key, 4])), opens - keeps, 0)]),
      ...(arms === null ? [] : SIDES.map((side) => {
        const waves: readonly (readonly [IArm, number])[] = [[arms[0], sinks], [arms[1], PUSHES], [arms[2], closes], [arms[3], total - closes], [[20, 10], settles / 2], [[0, 5], settles / 2]];
        const [first, ...others] = waves.map(([[swing, elbow], seconds]) => propAct.comes(onPart("a", `${side}Palm`), handAt(side, armAt(swing, elbow)), seconds, propAct.nearly(35)));
        return propAct.passes(`${side} arm swings`, at(STAGE_START.id, STILL), [first!, ...others]);
      })),
      sees("the body rises to its height", rises / total, { type: "distance", from: held(MASS, at("goes/takeoff")), to: MASS, along: AXES.up }, { least: apex - 0.05, most: apex + 0.05 }),
      ...(turns === undefined ? SIDES.map((side) => sees(`the ${side} foot is in the air`, rises / total, { type: "distance", from: onPart("ground", "top"), to: onPart("a", `${side}ToePads`), along: AXES.up }, { least: 0.05 })) : []),
      promised("it ends standing", here(), at("goes/stood"), { type: "distance", from: held(onPart("a"), STAGE_START), to: onPart("a"), along: AXES.up }, { least: up - 0.04, most: up + 0.04 }),
    ];
  }

  /** What is seen at a share of the time in the air. */
  export function sees(id: string, share: number, measure: Parameters<typeof promised>[3], within: IAutoMovieStagingBound): IAutoMovieStagingStatement {
    return promised(id, here(), inAir(share), measure, within);
  }

  /** The moment at a share of the time in the air. */
  export function inAir(share: number): IAutoMovieInstantReference {
    return { type: "between", from: at("goes/takeoff"), to: at("goes/land"), share };
  }

  function shown(id: string, from: string, shape: Readonly<Record<string, number>>, arrives: number, lasts: IAutoMovieInstantReference | number): IAutoMovieStagingStatement {
    const [first, ...others] = Object.entries(shape).map(([key, value]): IAutoMovieMotionBend => {
      const [of, axis] = key.split(".") as [string, string];
      return { coordinate: { body: "a", of, axis }, value, spread: 5 };
    });
    return AutoMovieMotionPosture.show({ id, location: here(), from: at(`goes/${from}`), bends: [first!, ...others], arrives, lasts });
  }
}

const SIDES: readonly [AutoMovieHumanSide, AutoMovieHumanSide] = ["left", "right"];
const MASS = { type: "mass", bodies: ["a"] } as const;
const GRAVITY: number = 9.81;

/** Seconds of standing, of the dip, of the push and from the landing to a stand. */
const STILL: number = 0.3;
const SINKS: number = 0.45;
const PUSHES: number = 0.3;
const SETTLES: number = 0.7;
/** Back in the dip, up with the push, and ahead at the landing. */
const SWINGS = [[-35, 10], [150, 10], [115, 10], [70, 10]] as const;
