import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieQuaternion, IAutoMovieStagingGroup, IAutoMovieStagingPath } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { turnedBy } from "../../../internal/test/staging/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionForce } from "../../../primitives/outside/AutoMovieMotionForce";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { goesWay } from "./goesWay";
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

  /** The attitude of the hips. Positive degrees lift the left side of a body that lies on its front, and `pitch` lifts its head. */
  export function turned(lying: ILying, roll: number = 0, pitch: number = 0): IAutoMovieQuaternion {
    const { multiply } = AutoMovieGeometryQuaternion;
    return multiply(turnedBy("z", roll), turnedBy("x", (lying === "prone" ? 90 : lying === "supine" ? -90 : 0) - pitch));
  }

  /** The person with the hips so many metres below the surface. */
  export function placed(person: Parameters<typeof placePerson>[0]["person"], lying: ILying, deep: number, values: Parameters<typeof placePerson>[0]["values"] = []): IPlacedModel {
    const { body, ...model } = placePerson({ id: "a", person, at: { x: 0, y: 0, z: 0 }, values });
    return { ...model, body: { ...body, start: { in: { type: "world" }, place: { position: { x: 0, y: WATER - deep, z: 0 }, rotation: turned(lying) }, values } } };
  }

  /** Fresh water, which may flow toward the swimmer by some metres per second. */
  export function water(against: number = 0): IAutoMovieStagingGroup {
    return AutoMovieMotionForce.immerse({
      id: "water", location: here(), from: STAGE_START, lasts: null, fluid: { on: { bodies: ["a"] }, surface: SURFACE, bounded: true, density: 998, viscosity: 0.001, flow: { x: 0, y: 0, z: -against } },
    });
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

  /**
   * Both palms go round their places: the acts `left strokes` and `right strokes`.
   *
   * @param later Share of a cycle by which the right hand comes later than the left one.
   */
  export function strokes(rows: readonly [IStroke, ...IStroke[]], { begins, seconds, count }: ICycles, later: number = 0): readonly IAutoMovieStagingGroup[] {
    return SIDES.map((side) => {
      const own = rows.map(({ share, ...place }) => ({ place, share: side === "left" ? share : share + later > 1 ? share + later - 1 : share + later })).sort((a, b) => a.share - b.share);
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

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
