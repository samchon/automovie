import { AutoMovieGeometryRotationOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieQuaternion, IAutoMovieStagingGoal, IAutoMovieStagingRotation, IAutoMovieVector3 } from "@automovie/interface";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { OPEN_PLACE } from "../../../internal/statement/OPEN_PLACE";
import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { held } from "../../../internal/statement/held";
import { valued } from "../../../internal/statement/valued";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { bounded } from "../../../internal/statement/bounded";
import { limbs } from "./limbs";

/**
 * Wishes for single parts of any person at a moment of an act, beside what the act itself moves.
 *
 * Places and directions are those of the person at the begin of the staging: `x` to the left, `y`
 * up from the ground and `z` ahead. A place is stated in metres of the figure of `limbs.metres`,
 * and whoever acts gets it in legs of their own.
 */
export namespace bodyWish {
  /** A place before a person. */
  export interface IPlace extends IAutoMovieVector3 {
    /** `scene` where it is that of a thing, such as a ball on the ground, whose metres nobody's legs change. */
    readonly by?: "scene";
  }

  /** When a part is so, and the moment at which it sets out for it. */
  export interface IWhen {
    readonly at: IAutoMovieInstantReference;
    readonly from: IAutoMovieInstantReference;
  }

  /** A place before a person who stands on the ground at the begin. */
  export function spot(person: string, { x, y, z, by }: IPlace, rotation: IAutoMovieStagingRotation = LEVEL): IAutoMovieFrameOffset {
    const hips = held(onPart(person), STAGE_START);
    return by === "scene" ? shifted(shifted(hips, limbs.metres({ y: -limbs.HIPS }, person)), { x, y, z }, rotation) : shifted(hips, limbs.metres({ x, y: y - limbs.HIPS, z }, person), rotation);
  }

  /** A place whose `+Y` runs along a direction and whose `+Z` runs as near as it can along a second one. */
  export function aimed(person: string, place: IPlace, normal: IAutoMovieVector3, along: IAutoMovieVector3 = across(normal)): IAutoMovieFrameOffset {
    return spot(person, place, turnTo(normal, along));
  }

  /** The turn that brings `+Y` to a direction and `+Z` as near as it can to a second one. */
  export function turnTo(normal: IAutoMovieVector3, along: IAutoMovieVector3 = across(normal)): IAutoMovieQuaternion {
    return AutoMovieGeometryRotationOperations.aimPlane(Y, Z, AutoMovieGeometryVector3.normalize(normal), AutoMovieGeometryVector3.normalize(along), 0);
  }

  /** A part turns to the left of where the person looks at the begin, about the upright. */
  export function turns(id: string, person: string, part: string | undefined, when: IWhen, degrees: number): IAutoMovieStagingGoal {
    return wish(id, onPart(person, part), spot(person, ORIGIN, turnedBy("y", degrees)), when, { turnY: exact(0) });
  }

  /** The normal of a site, such as that of a palm, looks along a direction within some degrees. */
  export function looks(id: string, person: string, site: string, when: IWhen, along: IAutoMovieVector3, within: number = 25): IAutoMovieStagingGoal {
    return wish(id, onPart(person, site), aimed(person, ORIGIN, along), when, { turnX: about(within), turnZ: about(within) });
  }

  /** A part is at a place. An axis that is not stated is open. */
  export function goes(id: string, person: string, part: string | undefined, when: IWhen, { x, y, z }: Partial<IAutoMovieVector3>): IAutoMovieStagingGoal {
    return wish(id, onPart(person, part), spot(person, { x: x ?? 0, y: y ?? limbs.HIPS, z: z ?? 0 }), when, {
      ...(x === undefined ? {} : { x: exact(0) }), ...(y === undefined ? {} : { y: exact(0) }), ...(z === undefined ? {} : { z: exact(0) }),
    });
  }

  /** A joint has a value, degrees by which it is bent unless another axis is named. */
  export function bends(id: string, person: string, of: string, when: IWhen, value: number, axis: string = "flexion"): IAutoMovieStagingGoal {
    return { ...valued(id, when.at, { coordinate: { body: person, of, axis }, value, spread: 3 }), location: here(), approach: { from: when.from } };
  }

  /** Any frame in the axes of another one. What is not held is open. */
  export function wish(id: string, frame: IAutoMovieFrameReference, target: IAutoMovieFrameReference, { at, from }: IWhen, hold: IAutoMovieDirections): IAutoMovieStagingGoal {
    return { type: "goal", id, location: here(), when: { type: "moment", at }, approach: { from }, aim: { type: "frame", in: target, frame, hold: { ...OPEN_PLACE, ...OPEN_TURNS, ...hold } } };
  }

  function across({ y }: IAutoMovieVector3): IAutoMovieVector3 {
    return Math.abs(y) < 0.9 ? Y : Z;
  }

  function exact(value: number) {
    return { type: "held", value } as const;
  }

  function about(degrees: number) {
    return bounded(degrees);
  }
}

const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
