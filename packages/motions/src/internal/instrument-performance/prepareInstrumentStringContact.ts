import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieClosestSegmentPoints,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Bind signed offsets along a string's own +X, in metres.
 *
 * The guitar's fret crossings and soundboard projection follow AutoMovie
 * b978939521f4e8a66a39b0809f07827190a64f2a,
 * handling/internal/resolveGuitarStringContact.ts. The bounded closest-point
 * kernel owns the geometry. Instruments without authored fret bars retain
 * the equal-tempered string convention of Hand.voice.
 */
export function prepareInstrumentStringContact(
  affordances: ReadonlyMap<string, IAutoMovieAffordance>,
  string: IAutoMovieAffordance,
): IStringContact {
  const length: number = string.length!;
  const fretboard: boolean = affordances.get("fret1")?.kind === "bar";
  const board: IAutoMovieAffordance | undefined = affordances.get("body");
  const axis: IBar = bar(string);
  const frets = new Map<number, number>();
  let sounding: number | undefined;

  /** Express a bound point in the string's own frame. */
  function local(point: IAutoMovieVector3): number {
    return AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(point, string.frame.translation),
      axis.axis,
    );
  }

  return {
    stop(fret: number): number {
      const previous: number | undefined = frets.get(fret);
      if (previous !== undefined) return previous;
      const offset: number = fretboard
        ? crossed(`fret${fret}`)
        : length * (0.5 - (2 ** (-(fret - 1) / 12) + 2 ** (-fret / 12)) / 2);
      frets.set(fret, offset);
      return offset;
    },
    sound(): number {
      if (sounding !== undefined) return sounding;
      if (board?.kind !== "surface") return (sounding = length / 4);
      const point: IAutoMovieVector3 = board.frame.translation;
      const projected: IAutoMovieClosestSegmentPoints =
        AutoMovieEngineMath.closestPointsBetweenSegments(axis.start, axis.end, point, point);
      sounding = local(projected.pointA);
      if (Math.abs(sounding) >= length / 2 - COINCIDENCE)
        refuse(board.id, "the soundboard centre must project inside the string", string.id);
      return sounding;
    },
  };

  /** Bind the physical crossing of the named fret with this string. */
  function crossed(id: string): number {
    const fret: IAutoMovieAffordance | undefined = affordances.get(id);
    if (fret?.kind !== "bar" || !(fret.length! > 0))
      refuse(id, "a fretted note needs a sized fret bar", string.id);
    const span: IBar = bar(fret);
    const crossing: IAutoMovieClosestSegmentPoints =
      AutoMovieEngineMath.closestPointsBetweenSegments(
        axis.start,
        axis.end,
        span.start,
        span.end,
      );
    const offset: number = local(crossing.pointA);
    if (
      crossing.distance > COINCIDENCE || Math.abs(offset) >= length / 2 - COINCIDENCE ||
      Math.abs(AutoMovieEngineVector3.dot(axis.axis, span.axis)) >= 1 - COINCIDENCE
    )
      refuse(id, "the fret must cross the playing span of the string", string.id);
    return offset;
  }
}

interface IStringContact {
  stop(fret: number): number;
  sound(): number;
}

interface IBar {
  start: IAutoMovieVector3;
  end: IAutoMovieVector3;
  axis: IAutoMovieVector3;
}

/** Read the ends of a rigid bar along its authored axis. */
function bar({ frame, length }: IAutoMovieAffordance): IBar {
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    X,
  );
  return {
    axis,
    start: AutoMovieEngineVector3.addScaled(
      frame.translation,
      axis,
      -length! / 2,
    ),
    end: AutoMovieEngineVector3.addScaled(frame.translation, axis, length! / 2),
  };
}

/** Report the authored guitar geometry that prevents a contact. */
function refuse(site: string, reason: string, string: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "instrument.prop",
    value: site,
    reason: `${string}: ${reason}`,
    fix: "supply the instrument's rigid string, fret and soundboard contacts",
  });
}

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const COINCIDENCE: number = 1e-6;
