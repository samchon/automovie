import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { IHumanBreastBase } from "./IHumanBreastBase";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import { moundHumanBreast } from "./moundHumanBreast";

/** The points of the breasts stand no farther to the side than this direction, in degrees. */
const SIDE: number = 18;
/** ESTIMATE: the bust point lies no farther beside the middle of its breast than this share of the half width of the base. There it is nearly as steep as anywhere. */
const FARTHEST: number = 0.5;
/** Degrees to both sides over which a slope is read. */
const NEAR: number = 0.25;
/** The point stands as far out as it was asked for to this length, in millimetres, and its skin is level to this many of them on a degree. */
const EXACT: number = 1e-7;
const ROUNDS: number = 40;
const DEGREE: number = Math.PI / 180;

/**
 * Direction of the middle of the left breast from the middle of the chest, in degrees, so that both bust points stand `width` apart on
 * the drawn section.
 *
 * A bust point is the foremost point of its breast (ISO 8559-1, ANSUR 1988). There the skin runs level across the body. The ribs
 * fall back to the side, so the foremost skin lies nearer to the median than the middle of the breast that lifts it, and the middle
 * is laid as far outwards as makes the skin level at the point. Where the ribs fall back too fast for that, it is laid as far as a breast
 * allows. Where the chest is too narrow, the points stand at its sides.
 *
 * @param ribs Skin of the chest without its breasts.
 * @param height How far the middle of the breast stands out of that skin.
 * @returns With the direction, how far the point stands before the middle of the chest, and by how many millimetres on a degree the skin
 * still comes forward towards the median there.
 */
export function aimHumanBreast(
  ribs: IHumanLimbSkin, { place, half, fold, upper }: IHumanBreastBase & { readonly place: number }, width: number, height: number,
): { readonly direction: number; readonly ahead: number; readonly slant: number } {
  const base: IHumanBreastBase = { half, fold, upper };
  const lift = (off: number): number => height * moundHumanBreast(base, off, 0);
  const steep = (read: (at: number) => number, at: number): number => (read(at + NEAR) -
    read(at - NEAR)) /
    (2 *
    NEAR);
  /** The skin at a direction, and how far beside it the middle of the breast has to lie. */
  const stand = (
    direction: number,
  ): { readonly radius: number; readonly off: number; readonly slant: number } => {
    const radius: number = ribs.radius(place, direction);
    const turn: number = DEGREE * AutoMovieGeometryMath.cos(direction * DEGREE) /
      AutoMovieGeometryMath.sin(direction * DEGREE);
    const rise: number = steep((at) => ribs.radius(place, at), direction) +
      radius * turn;
    // The drawing adds both projections. With closely spaced points the
    // other base can still be rising here. Its centre is the reflection
    // of (direction - off) in the median, fixed while the slope is read.
    const other = (off: number): number => 2 * direction - 180 - off;
    const ahead = (off: number): number => {
      const own: number = rise + steep(lift, off) + lift(off) * turn;
      const across: number = other(off);
      return across <= -half - NEAR ? own : own + steep(lift, across) + lift(across) * turn;
    };
    const most: number = FARTHEST * half;
    // A centre on the other half would exchange the two breasts.
    const least: number = Math.max(-most, direction - 90);
    let last: number | undefined;
    let slant: number = 0;
    const read = (off: number): number => {
      last = off;
      slant = ahead(off);
      return slant;
    };
    const off: number = AutoMovieGeometryIllinois.root(read, least, most, EXACT, ROUNDS) ??
      (ahead(0) > 0 ? most : least);
    return { radius: radius + lift(off) + lift(other(off)), off, slant: Object.is(last, off) ? slant : ahead(off) };
  };
  // Keep the direction's complete reading when the solver accepts it.
  let last: { direction: number; value: ReturnType<typeof stand> } | undefined;
  const miss = (direction: number): number => {
    const value = stand(direction);
    last = { direction, value };
    return value.radius * AutoMovieGeometryMath.cos(direction * DEGREE) - width / 2;
  };
  const point: number = AutoMovieGeometryIllinois.root(
    miss, SIDE, 90, EXACT, ROUNDS) ?? SIDE;
  const { radius, off, slant } = last && Object.is(last.direction, point) ? last.value : stand(point);
  return {
    direction: point - off,
    ahead: radius * AutoMovieGeometryMath.sin(point * DEGREE),
    slant,
  };
}
