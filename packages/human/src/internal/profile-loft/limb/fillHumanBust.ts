import { AutoMovieGeometryIllinois } from "@automovie/geometry";

import type { IHumanBreastBase } from "./IHumanBreastBase";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { IHumanMound } from "./IHumanMound";
import { aimHumanBreast } from "./aimHumanBreast";
import { raiseHumanBust } from "./raiseHumanBust";
import { tapeHumanSkin } from "./tapeHumanSkin";

/**
 * The breasts that fill the tape over the bust on given ribs, with their points as far apart as they were asked for.
 *
 * The tape grows with the height of the breasts and with nothing else here, so ribs have one pair of breasts for a tape. Where the ribs
 * alone are wider than the tape, they have none.
 *
 * @param ribs Skin of the chest without its breasts.
 * @param cage The same, from its middle at `0..359` degrees.
 * @param height Near which the breasts are looked for first.
 */
export function fillHumanBust(
  ribs: IHumanLimbSkin, cage: Float64Array, base: IHumanBreastBase & { readonly place: number },
  { width, girth }: { readonly width: number; readonly girth: number }, height: number,
): IFilled {
  // fitHumanLimb works at a mean radius of 100 mm. A smaller
  // chest has proportionally smaller objective weights. Larger
  // chests still have the same absolute calliper and tape limits.
  const scale = Math.min(1, girth / (2 * Math.PI * 100));
  let near: number | undefined;
  let nearOff: number | undefined;
  const fill = (out: number): IFilled => {
    const { direction, point, ahead, slant } = aimHumanBreast(ribs, base, width, out, near, nearOff, scale);
    near = point;
    nearOff = point - direction;
    const mound: IHumanMound = { ...base, height: out, direction };
    return {
      mound,
      // At the lower bound the entire section is the measured cage.
      full: out === 0 ? cage.slice() : cage.map((radius, degree) =>
        raiseHumanBust(radius, mound, degree, 0),
      ),
      ahead,
      slant,
    };
  };
  // Illinois reads both ends even when the first is a root. Keep the
  // lower end and the last trial only, local to this cage and bracket.
  const search = (from: number, to: number): IFilled | null => {
    let lower: IFilled | undefined;
    let last: IFilled | undefined;
    const over = (out: number): number => {
      last = fill(out);
      if (Object.is(out, from)) lower = last;
      return tapeHumanSkin(last.full) - girth;
    };
    const root = AutoMovieGeometryIllinois.root(over, from, to, TAPE * scale, ROUNDS);
    if (root === null && from !== 0) return null;
    const chosen = root ?? 0;
    if (last && Object.is(chosen, last.mound.height)) return last;
    if (lower && Object.is(chosen, lower.mound.height)) return lower;
    // Rebuild only if the returned estimate is neither retained argument.
    return fill(chosen);
  };
  if (height > NEAR) {
    const beside = search(height - NEAR, height + NEAR);
    if (beside) return beside;
  }
  // Starting at zero always returns a section, even for a short tape.
  return search(0, girth / (2 * Math.PI))!;
}
/** Millimetres beside the last height between which the next one is looked for first. */
const NEAR: number = 1;
/**
 * Millimetres on the tape. Differencing two trial residuals over the
 * 0.01 mm rib probe adds at most 0.001 mm per mm at unit scale, half
 * the chest fit's 0.002 weight. The finished tape is checked at 0.01 mm.
 */
const TAPE: number = 5e-6;

const ROUNDS: number = 40;

/** The breasts on some ribs, and the section over both. */
interface IFilled {
  readonly mound: IHumanMound;
  /** From the middle of the chest to the skin over the breasts, at `0..359` degrees. */
  readonly full: Float64Array;
  /** How far a bust point stands before the middle of the chest, in millimetres. */
  readonly ahead: number;
  /** By how many millimetres on a degree the skin still comes forward towards the median there. */
  readonly slant: number;
}
