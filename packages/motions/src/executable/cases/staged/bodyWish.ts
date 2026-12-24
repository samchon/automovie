import { AutoMovieGeometryRotationOperations } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieQuaternion, IAutoMovieStagingGoal, IAutoMovieVector3 } from "@automovie/interface";

import { OPEN_PLACE } from "../../../internal/statement/OPEN_PLACE";
import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { held } from "../../../internal/statement/held";
import { valued } from "../../../internal/statement/valued";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { turnedBy } from "../../../internal/test/staging/turnedBy";

/**
 * Wishes for single parts of any person at a moment of an act, beside what the act itself moves.
 *
 * Places and directions are those of the person at the begin of the staging: `x` to the left, `y`
 * up from the ground and `z` ahead.
 */
export namespace bodyWish {
  /** When a part is so, and the moment at which it sets out for it. */
  export interface IWhen {
    readonly at: IAutoMovieInstantReference;
    readonly from: IAutoMovieInstantReference;
  }

  /** A place before a person who stands on the ground at the begin. */
  export function spot(person: string, { x, y, z }: IAutoMovieVector3, rotation: IAutoMovieQuaternion = turnedBy("y", 0)): IAutoMovieFrameOffset {
    return { type: "offset", from: held(onPart(person), STAGE_START), by: { position: { x, y: y - HIPS, z }, rotation } };
  }

  /** A place whose `+Y` runs along a direction and whose `+Z` runs as near as it can along a second one. */
  export function aimed(person: string, place: IAutoMovieVector3, normal: IAutoMovieVector3, along: IAutoMovieVector3 = across(normal)): IAutoMovieFrameOffset {
    return spot(person, place, turnTo(normal, along));
  }

  /** The turn that brings `+Y` to a direction and `+Z` as near as it can to a second one. */
  export function turnTo(normal: IAutoMovieVector3, along: IAutoMovieVector3 = across(normal)): IAutoMovieQuaternion {
    return AutoMovieGeometryRotationOperations.aimPlane(Y, Z, unit(normal), unit(along), 0);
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
    return wish(id, onPart(person, part), spot(person, { x: x ?? 0, y: y ?? HIPS, z: z ?? 0 }), when, {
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

  /** Metres from the ground to the hips of the average man who stands. */
  export const HIPS: number = 0.93;

  function across({ y }: IAutoMovieVector3): IAutoMovieVector3 {
    return Math.abs(y) < 0.9 ? Y : Z;
  }

  function unit({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
    const length: number = Math.hypot(x, y, z);
    return { x: x / length, y: y / length, z: z / length };
  }

  function exact(value: number) {
    return { type: "held", value } as const;
  }

  function about(degrees: number) {
    return { type: "bounded", least: -degrees, most: degrees } as const;
  }
}

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
