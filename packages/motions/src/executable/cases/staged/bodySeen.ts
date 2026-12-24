import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingBound, IAutoMovieStagingInterval, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { promised } from "./promised";

/** What is seen of bodies at moments of a case, as promises. A part that is named alone is one of the person `a`. */
export namespace bodySeen {
  /** A moment, or two between which it is seen all the time. */
  export type IWhen = string | readonly [from: string, to: string];

  /** A part of the person `a`, or any frame. */
  export type IPart = string | IAutoMovieFrameReference;

  /** Up, ahead and to the left of the world. */
  export const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  export const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  export const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

  /** A joint is bent by degrees between two bounds, about the axis `x` where it is a ball. */
  export function bent(link: string, when: IWhen, least: number, most: number, axis: string = "flexion"): IAutoMovieStagingStatement {
    return promised(`${link} is bent at ${wordOf(when)}`, here(), momentOf(when), { type: "coordinate", coordinate: { body: "a", of: link, axis } }, { least, most });
  }

  /** A part lies some metres farther along a direction than another one. */
  export function past(part: IPart, of: IPart, along: IAutoMovieVector3, when: IWhen, within: IAutoMovieStagingBound): IAutoMovieStagingStatement {
    return promised(`${nameOf(part)} is past ${nameOf(of)} along ${along.x} ${along.y} ${along.z} at ${wordOf(when)}`, here(), momentOf(when), { type: "distance", from: frameOf(of), to: frameOf(part), along }, within);
  }

  /** Two parts are some metres apart. */
  export function apart(a: IPart, b: IPart, when: IWhen, within: IAutoMovieStagingBound): IAutoMovieStagingStatement {
    return promised(`${nameOf(a)} is apart from ${nameOf(b)} at ${wordOf(when)}`, here(), momentOf(when), { type: "distance", from: frameOf(b), to: frameOf(a) }, within);
  }

  /** A part has moved by some metres since a moment, along a direction if one is stated. */
  export function moved(part: IPart, since: string, when: IWhen, within: IAutoMovieStagingBound, along?: IAutoMovieVector3): IAutoMovieStagingStatement {
    const frame: IAutoMovieFrameReference = frameOf(part);
    return promised(`${nameOf(part)} moved from ${wordOf(since)} to ${wordOf(when)}`, here(), momentOf(when), {
      type: "distance", from: held(frame, at(since)), to: frame, ...(along === undefined ? {} : { along }),
    }, within);
  }

  /** The line from one part to another one makes an angle between two bounds with a direction. */
  export function leans(from: IPart, to: IPart, axis: IAutoMovieVector3, when: IWhen, within: IAutoMovieStagingBound): IAutoMovieStagingStatement {
    return promised(`the line from ${nameOf(from)} to ${nameOf(to)} at ${wordOf(when)}`, here(), momentOf(when), {
      type: "angle", a: { type: "world" }, axisA: axis, b: { type: "aimed", from: frameOf(from), axis: AHEAD, toward: frameOf(to) }, axisB: AHEAD,
    }, within);
  }

  /** A part is turned to the left of another one, about its upright, by degrees between two bounds. */
  export function turned(part: IPart, of: IPart, when: IWhen, { least, most }: { readonly least: number; readonly most: number }): IAutoMovieStagingStatement {
    // The angle to the left side of the other one falls as the part turns to it.
    return promised(`${nameOf(part)} is turned from ${nameOf(of)} at ${wordOf(when)}`, here(), momentOf(when), { type: "angle", a: frameOf(of), axisA: LEFT, b: frameOf(part), axisB: AHEAD }, { least: 90 - most, most: 90 - least });
  }

  function frameOf(part: IPart): IAutoMovieFrameReference {
    return typeof part === "string" ? onPart("a", part) : part;
  }

  function nameOf(part: IPart): string {
    return typeof part === "string" ? part : part.type === "body" ? [part.body, part.frame ?? "root"].join(" ") : part.type === "held" ? `the place of ${nameOf(part.frame)}` : part.type === "offset" ? `beside ${nameOf(part.from)}` : part.type;
  }

  function momentOf(when: IWhen): IAutoMovieInstantReference | IAutoMovieStagingInterval {
    return typeof when === "string" ? at(when) : during(at(when[0]), at(when[1]));
  }

  /** An id has no slash. */
  function wordOf(when: IWhen): string {
    return (typeof when === "string" ? [when] : when).map((moment) => moment.split("/").at(-1)!).join(" to ");
  }
}
