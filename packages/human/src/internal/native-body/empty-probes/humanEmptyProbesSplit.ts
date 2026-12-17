import type { AutoMovieHumanEmptyProbes } from "../../../generation/anatomy/AutoMovieHumanEmptyProbes";
import type { IHumanProbeWall } from "../../conic/empty-probe-walls/IHumanProbeWall";
import type { IHumanProbeWallGap } from "../../conic/empty-probe-walls/IHumanProbeWallGap";
import type { IHumanProbeWallSide } from "../../conic/empty-probe-walls/IHumanProbeWallSide";
import { prepareHumanProbeWall } from "../../conic/empty-probe-walls/prepareHumanProbeWall";
import { readFacingHumanProbeWallGap } from "../../conic/empty-probe-walls/readFacingHumanProbeWallGap";
import { humanEmptyProbesRound } from "./humanEmptyProbesRound";

/**
 * The probe between two sides that part along a path from a common root,
 * such as the two legs below the crotch: at the station of `a`'s path
 * nearest its first knot where the facing walls first stand the required gap
 * apart, the midpoint between them.
 *
 * @param name The probe's name.
 * @param a The side whose path is walked from its first knot.
 * @param b The other side.
 * @returns The probe, or the widest gap found when none is wide enough.
 */
export function humanEmptyProbesSplit(
  name: string,
  a: ISide,
  b: ISide,
): AutoMovieHumanEmptyProbes.IProbe {
  const [first, last]: [number, number] = [
    a.family.knots[0]!,
    a.family.knots.at(-1)!,
  ];
  const derivation: string = `between ${label(a)} and ${label(b)}, walking ${label(a)}'s path from its first station ${humanEmptyProbesRound(first)} mm`;
  if (first > last)
    return {
      type: "unplaced",
      name,
      derivation,
      reason: "the path has no station",
    };
  const aWall: IHumanProbeWall =
    prepareHumanProbeWall(a.family);
  const bWall: IHumanProbeWall =
    a.family === b.family ? aWall : prepareHumanProbeWall(b.family);
  const left: IHumanProbeWallSide = {
    wall: aWall,
    reflected: a.reflected,
  };
  const right: IHumanProbeWallSide = {
    wall: bWall,
    reflected: b.reflected,
  };
  function face(station: number): IHumanProbeWallGap {
    return readFacingHumanProbeWallGap(left, station, right);
  }
  let below: number = first;
  let widest: IHumanProbeWallGap | null = null;
  for (let station: number = first; station <= last; station += STEP_MM) {
    const gap: IHumanProbeWallGap = face(station);
    if (
      widest === null ||
      gap.gap - gap.required > widest.gap - widest.required
    )
      widest = gap;
    if (gap.gap < gap.required) {
      below = station;
      continue;
    }

    // Bisect between the last station too narrow and the first wide enough; the wide end always qualifies.
    let above: number = station;
    let found: IHumanProbeWallGap = gap;
    if (station > first)
      for (let k: number = 0; k < 40; ++k) {
        const mid: number = (below + above) / 2;
        const at: IHumanProbeWallGap = face(mid);
        if (at.gap >= at.required) [above, found] = [mid, at];
        else below = mid;
      }
    return {
      type: "placed",
      name,
      derivation: `${derivation}: the first station where the walls stand ${humanEmptyProbesRound(found.gap)} mm apart against ${humanEmptyProbesRound(found.required)} mm required, ${humanEmptyProbesRound(above)} mm`,
      point: found.middle,
    };
  }
  return {
    type: "unplaced",
    name,
    derivation,
    reason:
      widest === null
        ? "the path has no station"
        : `no station's walls stand far enough apart; the widest stand ${humanEmptyProbesRound(widest.gap)} mm apart against ${humanEmptyProbesRound(widest.required)} mm required`,
  };
}

type ISide = AutoMovieHumanEmptyProbes.ISide;

/**
 * Station step, mm, at which a gap's walls are first sought along a path
 * before the qualifying station is bisected.
 */
const STEP_MM: number = 1;

/**
 * A side's name: the family's, followed by `.mirror` for the twin.
 */
function label(side: ISide): string {
  return side.reflected ? `${side.family.name}.mirror` : side.family.name;
}
