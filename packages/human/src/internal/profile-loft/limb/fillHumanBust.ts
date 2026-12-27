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
  const fill = (out: number): IFilled => {
    const { direction, ahead, slant } = aimHumanBreast(ribs, base, width, out);
    const mound: IHumanMound = { ...base, height: out, direction };
    return {
      mound,
      full: cage.map((radius, degree) =>
        raiseHumanBust(radius, mound, degree, 0),
      ),
      ahead,
      slant,
    };
  };
  const over = (out: number): number => tapeHumanSkin(fill(out).full) - girth;
  const search = (from: number, to: number): number | null => AutoMovieGeometryIllinois.root(
    over,
    from,
    to,
    EXACT,
    ROUNDS,
  );
  return fill(
    (height > NEAR ? search(height - NEAR, height + NEAR) : null) ?? search(0, girth / (2 * Math.PI)) ?? 0,
  );
}
/** Millimetres beside the last height between which the next one is looked for first. */
const NEAR: number = 1;
/** The tape has its girth to this length, in millimetres. */
const EXACT: number = 1e-6;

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
