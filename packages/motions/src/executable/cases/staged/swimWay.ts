import type { AutoMovieBodySide, IAutoMovieStagingGroup, IAutoMovieStagingPath, IAutoMovieStagingRotation, IAutoMovieStagingValue } from "@automovie/interface";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { sum } from "../../../internal/statement/sum";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionAquatic } from "../../../templates/activity/sport/AutoMovieMotionAquatic";
import { valuesOf } from "../../../internal/expression/valuesOf";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { goesWay } from "./goesWay";
import type { grooves } from "./grooves";
import type { playRows } from "./playRows";
import { handAt } from "./handAt";
import { propAct } from "./propAct";

/** The person `a` in deep water, and strokes of the arms that come again in every cycle. */
export namespace swimWay {
  /** Metres from the ground to the surface. */
  export const WATER: number = 2;

  /** The surface, whose `+Y` looks up. */
  export const SURFACE = worldAt({ x: 0, y: WATER, z: 0 });

  /** The way the body lies: on the front with the head ahead, on the back with the feet ahead, or upright. */
  export type ILying = "prone" | "supine" | "upright";

  /** Degrees by which a body that lies so has gone over from standing. */
  const OVER: Readonly<Record<ILying, number>> = { prone: 90, supine: -90, upright: 0 };

  /** The attitude of the hips. Positive degrees lift the left side of a body that lies on its front, and `pitch` lifts its head. */
  export function turned(lying: ILying, roll: number = 0, pitch: number = 0): IAutoMovieStagingRotation {
    return { ...LEVEL, turns: [{ axis: "z", degrees: roll }, { axis: "x", degrees: sum(OVER[lying], -pitch) }] };
  }

  /** The person with the hips so many metres below the surface. */
  export function placed(person: Parameters<typeof placePerson>[0]["person"], lying: ILying, deep: number, values: readonly IAutoMovieStagingValue[] = []): IPlacedModel {
    const { body, ...model } = placePerson({ id: "a", person, at: ORIGIN, values });
    return { ...model, body: { ...body, start: { in: { type: "world" }, place: { position: { x: 0, y: WATER - deep, z: 0 }, rotation: rotatedBy("x", OVER[lying]) }, values } } };
  }

  /** Where the hips are at a second: metres ahead and below the surface, and how the body then lies. */
  export interface IMark {
    readonly at: number;
    readonly z?: number;
    readonly deep: number;
    readonly roll?: number;
    readonly pitch?: number;
  }

  /** The way of the hips. */
  export function goes(lying: ILying, marks: readonly [IMark, IMark, ...IMark[]]): IAutoMovieStagingPath {
    const [first, second, ...others] = marks.map(({ at: seconds, z = 0, deep, roll, pitch }): goesWay.IMark => ({ at: seconds, place: { x: 0, y: WATER - deep, z }, turned: turned(lying, roll, pitch) }));
    return goesWay("a", { type: "world" }, [first!, second!, ...others]);
  }

  /** Where a palm is at a share of a cycle, in the axes of the chest: up is toward the head. */
  export interface IStroke extends Pick<handAt.IPlace, "out" | "up" | "ahead" | "fingers" | "palm"> {
    /** Above 0 and at most 1. */
    readonly share: number;
  }

  /** How often strokes come. */
  export interface ICycles {
    /** Second at which the first cycle begins. */
    readonly begins: number;

    /** Seconds of a cycle. */
    readonly seconds: number;
    readonly count: number;
  }

  /** Strokes that carry the body on or keep it where it is. */
  export interface ISwims extends ICycles {
    readonly lying: ILying;

    /** The way of the hips: where they are before the strokes, as these begin, and on. */
    readonly marks: readonly [IMark, IMark, IMark, ...IMark[]];

    /** The places of the palms. */
    readonly rows: readonly [IStroke, ...IStroke[]];

    /** Share of a cycle by which the right hand comes later than the left one. */
    readonly later?: number;

    /** Joints of the legs, the trunk and the head over a cycle. The person begins with those of its share 0. */
    readonly moves: readonly grooves.IVoice[];
  }

  /** The person in the water with the joints as the first cycle begins. */
  export function swimmer(person: Parameters<typeof placePerson>[0]["person"], { lying, marks: [{ deep }], moves }: ISwims): IPlacedModel {
    return placed(person, lying, deep, moves.flatMap(([[, shown]]) => valuesOf("a", shown)));
  }

  /** The act `swims` of the shipped template, and the way of the hips before it. */
  export function swims({ lying, marks: [stood, begun, next, ...others], begins, seconds, count, rows, later = 0, moves }: ISwims): readonly [IAutoMovieStagingPath, IAutoMovieStagingGroup] {
    const { course, pace } = goes(lying, [begun, next, ...others]);
    const arm = (side: AutoMovieBodySide): AutoMovieMotionPassage.IRepeat.IPart => ({
      id: `${side} arm`, phase: 0, joints: [], contacts: [],
      positions: sided(rows, side, later).map(({ place, share }, index) => ({
        name: `${side}${index}`, share, root: null, bends: [], named: [{ frame: onPart("a", `${side}Palm`), in: handAt(side, place), place: ORIGIN, spread: { distance: 0.03, angle: 30 } }],
      })),
    });
    return [
      goes(lying, [stood, begun]),
      AutoMovieMotionAquatic.swim({
        id: "swims", location: here(), from: at(STAGE_START.id, begins), carrier: { course, pace },
        strokes: {
          period: { least: seconds, most: seconds }, count,
          parts: [arm("left"), arm("right"), {
            id: "body", phase: 0, positions: [], contacts: [],
            joints: moves.map(([first, second, ...later]) => {
              const key = ([share, shown]: grooves.IKey) => ({ share, values: valuesOf("a", shown) });
              return { body: "a", pace: { type: "keyed" }, keys: [key(first), key(second), ...later.map(key)] };
            }),
          }],
        },
      }),
    ];
  }

  /** Values that come so many times in a cycle. */
  export function beats(count: number, [first, second, ...others]: grooves.IVoice): grooves.IVoice {
    const beat = (index: number) => ([share, shown]: grooves.IKey): readonly [number, playRows.IShown] => [(index + share) / count, shown];
    return [beat(0)(first), beat(0)(second), ...others.map(beat(0)), ...Array.from({ length: count - 1 }, (_, index) => [second, ...others].map(beat(index + 1))).flat()];
  }

  function sided(rows: readonly IStroke[], side: AutoMovieBodySide, later: number) {
    return rows.map(({ share, ...place }) => ({ place, share: side === "left" ? share : share + later > 1 ? share + later - 1 : share + later })).sort((a, b) => a.share - b.share);
  }

  /** Both palms go round their places beside another act: the acts `left strokes` and `right strokes`. */
  export function strokes(rows: readonly [IStroke, ...IStroke[]], { begins, seconds, count }: ICycles): readonly IAutoMovieStagingGroup[] {
    return SIDES.map((side) => {
      const own = sided(rows, side, 0);
      const last: number = own.at(-1)!.share;
      const [first, ...others] = own.map(({ place, share }, index) => ({
        end: onPart("a", `${side}Palm`), target: handAt(side, place), share, hold: propAct.nearly(30),
        // It comes on from where the cycle before left it.
        sets: index === 0 ? last : null,
      }));
      return AutoMovieMotionReach.repeat({ id: `${side} strokes`, location: here(), from: at(STAGE_START.id, begins), period: { least: seconds, most: seconds }, count, touches: [], places: [first!, ...others] });
    });
  }

  /** The moment at a share of a cycle, the first one being cycle 0. */
  export function moment({ begins, seconds }: ICycles, cycle: number, share: number) {
    return at(STAGE_START.id, begins + (cycle + share) * seconds);
  }
}
