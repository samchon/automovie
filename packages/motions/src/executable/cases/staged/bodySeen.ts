import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingBound, IAutoMovieStagingCondition, IAutoMovieStagingInterval, IAutoMovieStagingNumber, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { AXES } from "./AXES";
import { promised } from "./promised";

/** What is seen of bodies at moments of a case, as promises. A part that is named alone is one of the person `a`. */
export namespace bodySeen {
  /** The id of a moment, or any moment. */
  export type IMoment = string | IAutoMovieInstantReference;

  /** A moment, or two between which it is seen all the time. `null`, to the end of the staging. */
  export type IWhen = IMoment | IAutoMovieStagingInterval | readonly [from: IMoment, to: IMoment | null];

  /** A part of the person `a`, or any frame. */
  export type IPart = string | IAutoMovieFrameReference;

  /** A joint is bent by degrees between two bounds, about the axis `x` where it is a ball. */
  export function bent(link: string, when: IWhen, least: number, most: number, axis: string = "flexion"): IAutoMovieStagingCondition {
    return promised(`${link} is bent at ${wordOf(when)}`, here(), momentOf(when), { type: "coordinate", coordinate: { body: "a", of: link, axis } }, { least, most });
  }

  /** A part lies some metres farther along a direction than another one. */
  export function past(part: IPart, of: IPart, along: IAutoMovieVector3, when: IWhen, within: IAutoMovieStagingBound): IAutoMovieStagingCondition {
    return promised(`${nameOf(part)} is past ${nameOf(of)}${alongOf(along)} at ${wordOf(when)}`, here(), momentOf(when), { type: "distance", from: frameOf(of), to: frameOf(part), along }, within);
  }

  /** Two parts are some metres apart. */
  export function apart(a: IPart, b: IPart, when: IWhen, within: IAutoMovieStagingBound): IAutoMovieStagingCondition {
    return promised(`${nameOf(a)} is apart from ${nameOf(b)} at ${wordOf(when)}`, here(), momentOf(when), { type: "distance", from: frameOf(b), to: frameOf(a) }, within);
  }

  /** A part has moved by some metres since a moment, along a direction if one is stated. */
  export function moved(part: IPart, since: IMoment, when: IWhen, within: IAutoMovieStagingBound, along?: IAutoMovieVector3): IAutoMovieStagingCondition {
    const frame: IAutoMovieFrameReference = frameOf(part);
    return promised(`${nameOf(part)} moved${along === undefined ? "" : alongOf(along)} from ${wordOf(since)} to ${wordOf(when)}`, here(), momentOf(when), {
      type: "distance", from: held(frame, instantOf(since)), to: frame, ...(along === undefined ? {} : { along }),
    }, within);
  }

  /** The line from one part to another one makes an angle between two bounds with a direction. */
  export function leans(from: IPart, to: IPart, axis: IAutoMovieVector3, when: IWhen, within: IAutoMovieStagingBound): IAutoMovieStagingCondition {
    return promised(`the line from ${nameOf(from)} to ${nameOf(to)} at ${wordOf(when)}`, here(), momentOf(when), {
      type: "angle", a: { type: "world" }, axisA: axis, b: { type: "aimed", from: frameOf(from), axis: AXES.ahead, toward: frameOf(to) }, axisB: AXES.ahead,
    }, within);
  }

  /** A part is turned to the left of another one, about its upright, by degrees between two bounds. */
  export function turned(part: IPart, of: IPart, when: IWhen, { least, most }: { readonly least: number; readonly most: number }): IAutoMovieStagingCondition {
    // The angle to the left side of the other one falls as the part turns to it.
    return promised(`${nameOf(part)} is turned from ${nameOf(of)} at ${wordOf(when)}`, here(), momentOf(when), { type: "angle", a: frameOf(of), axisA: AXES.left, b: frameOf(part), axisB: AXES.ahead }, { least: 90 - most, most: 90 - least });
  }

  function frameOf(part: IPart): IAutoMovieFrameReference {
    return typeof part === "string" ? onPart("a", part) : part;
  }

  function nameOf(part: IPart): string {
    if (typeof part !== "string" && part.type === "carried" && part.frame.type === "world")
      return `beside ${nameOf(part.to)}`;
    if (typeof part === "string") return part;
    // A garment site includes its layer path. Only the condition's id needs a single segment.
    if (part.type === "body") return [part.body, part.frame ?? "root"].join(" ").replaceAll("/", " ");
    return part.type === "held" ? `the place of ${nameOf(part.frame)}` : part.type === "offset" ? `beside ${nameOf(part.from)}` : part.type;
  }

  function alongOf({ x, y, z }: IAutoMovieVector3): string {
    return ` along ${x} ${y} ${z}`;
  }

  function instantOf(moment: IMoment): IAutoMovieInstantReference {
    return typeof moment === "string" ? at(moment) : moment;
  }

  function momentOf(when: IWhen): IAutoMovieInstantReference | IAutoMovieStagingInterval {
    if (typeof when === "string") return at(when);
    if ("type" in when) return when;
    const [from, to] = when;
    return during(instantOf(from), to === null ? null : instantOf(to));
  }

  /** The words of a moment in an id, which has no slash. */
  function wordOf(when: IWhen): string {
    if (typeof when === "string") return when.replaceAll("/", " ");
    if (!("type" in when)) return `${wordOf(when[0])} to ${when[1] === null ? "the end" : wordOf(when[1])}`;
    switch (when.type) {
      case "interval": return wordOf([when.from, when.to]);
      case "between": return `${typeof when.share === "number" ? when.share : JSON.stringify(when.share)} of ${wordOf([when.from, when.to])}`;
      case "edge": return wordOf(`${when.statement} ${when.side}`) + laterOf(when.offset);
      case "instant": return wordOf(when.id) + laterOf(when.offset);
    }
  }

  function laterOf(offset: IAutoMovieStagingNumber = 0): string {
    return offset === 0 ? "" : ` and ${typeof offset === "number" ? offset : JSON.stringify(offset)}`;
  }
}
