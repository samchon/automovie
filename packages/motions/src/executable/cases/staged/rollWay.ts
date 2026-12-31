import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AXES } from "./AXES";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen } from "./bodySeen";
import { GROUND_TOP } from "./GROUND_TOP";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { tumbleWay } from "./tumbleWay";

type IBeat = AutoMovieMotionPassage.ICourse.IBeat;

/**
 * The person `a` lies with the head to `-Z` and rolls about their own length. Degrees count to
 * their left, from the back at 0 to the front at 180.
 *
 * The skin bears by the regions that lie down one after another, two of them at each change.
 */
export namespace rollWay {
  /** A roll. */
  export interface IRoll {
    readonly id: string;
    readonly from: IAutoMovieInstantReference;

    /** What faces down at the begin and at the end, as degrees that `FACES` or their opposites name. */
    readonly turns: readonly [begin: number, end: number];

    /** Metres to `+X` of the hips at the begin and at the end, and how far they are to `+Z`. */
    readonly x: readonly [begin: number, end: number];
    readonly z: number;

    /** Seconds of the roll, and of the rest after it, 0 when absent. */
    readonly seconds: number;
    readonly rests?: number;

    /** Whether it goes on to lie there after the rest. */
    readonly stays: boolean;

    /** What it rolls on. The ground when absent. */
    readonly on?: IAutoMovieFrameReference;
  }

  /**
   * One region of the skin after the other bears the body: the moments `on<degrees>` at which a
   * region is right under it, `onto<degrees>` at which two of them bear it, and `rested` after a rest.
   */
  export function over({ id, from, turns: [begin, end], x: [x0, x1], z, seconds, rests = 0, stays, on = GROUND_TOP }: IRoll): IAutoMovieStagingGroup {
    const forth: boolean = end > begin;
    const faces = [...FACES.map(([degrees, parts]) => [degrees - 360, parts] as const), ...FACES.slice(1)]
      .filter(([degrees]) => (forth ? degrees >= begin && degrees <= end : degrees >= end && degrees <= begin)).sort(([a], [b]) => (forth ? a - b : b - a));
    const stops: readonly (readonly [name: string, degrees: number])[] = faces.slice(1).flatMap(([degrees], index) => [[`onto${degrees}`, (faces[index]![0] + degrees) / 2], [`on${degrees}`, degrees]] as const);
    const [first, ...others] = stops.map(([name, degrees], index): IBeat => {
      const [before, was] = stops[index - 1] ?? ["begin", begin];
      const share: number = (degrees - begin) / (end - begin);
      return beat(name, (seconds * Math.abs(degrees - was)) / Math.abs(end - begin), {
        root: { frame: onPart("a"), in: { type: "world" }, place: { x: x0 + share * (x1 - x0), z }, spread: { distance: 0.06, angle: 20 } }, turns: tumbleWay.tips(before, "x", -90, degrees),
      });
    });
    const last: string = rests === 0 ? `on${end}` : "rested";
    return AutoMovieMotionPassage.course({
      id, location: here(), from, balanced: [], beats: [first!, ...others, ...(rests === 0 ? [] : [beat(last, rests)])],
      contacts: faces.flatMap(([degrees, parts], index) => {
        const next: number | undefined = faces[index + 1]?.[0];
        const comes: string = index === 0 ? "begin" : `onto${degrees}`;
        return parts.map((part): AutoMovieMotionPassage.ICourse.IContact => ({
          a: on, b: onPart("a", part), from: comes, to: next !== undefined ? `onto${next}` : stays ? null : last, sets: index === 0 ? null : index === 1 ? "begin" : `on${faces[index - 1]![0]}`,
          // The skin is not a wheel, so the body may slide aside on it.
          hold: { x: OPEN, y: ZERO, z: { type: "kept", at: at(`${id}/${comes}`) }, turnX: part === "seat" ? OPEN : TILTED, turnY: OPEN, turnZ: TILTED },
        }));
      }),
    });
  }

  /** The breast looks along a direction within 40 degrees. `null`, to the end of the staging. */
  export function faces(direction: keyof typeof AXES, when: string | readonly [from: string, to: string | null]): IAutoMovieStagingStatement {
    const along: IAutoMovieVector3 = AXES[direction];
    const [one, span] = typeof when === "string" ? [when, at(when)] : [when[0], during(at(when[0]), when[1] === null ? null : at(when[1]))];
    return promised(`the breast looks ${direction} at ${one.replaceAll("/", " ")}`, here(), span, { type: "angle", a: { type: "world" }, axisA: along, b: onPart("a", "chest"), axisB: AXES.ahead }, { most: 40 });
  }

  /** The trunk is level within some degrees. */
  export function level(when: bodySeen.IWhen, degrees: number = 20): IAutoMovieStagingStatement {
    return bodySeen.leans("hips", "neck", AXES.up, when, { least: 90 - degrees, most: 90 + degrees });
  }

  /** One shoulder lies under the other one. */
  export function onSide(side: "left" | "right", when: bodySeen.IWhen): IAutoMovieStagingStatement {
    return bodySeen.past(`${otherOf(side)}UpperArm`, `${side}UpperArm`, AXES.up, when, { least: limbs.metre(0.2) });
  }
}

/** What lies down as the body has turned to its left, chosen from where the regions look. */
const FACES: readonly (readonly [degrees: number, parts: readonly [string, string]])[] = [
  [0, ["seat", "upperBack"]], [30, ["leftKidney", "leftBack"]], [90, ["leftHip", "leftRibs"]], [158, ["leftPocketFront", "leftChest"]], [180, ["abdomen", "sternum"]],
  [202, ["rightPocketFront", "rightChest"]], [270, ["rightHip", "rightRibs"]], [330, ["rightKidney", "rightBack"]], [360, ["seat", "upperBack"]],
];

const TILTED = bounded(55);
