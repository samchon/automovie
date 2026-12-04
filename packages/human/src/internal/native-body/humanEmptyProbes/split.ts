import { prepareHumanProbeWall, readFacingHumanProbeWallGap } from "../../conic/AutoMovieHumanEmptyProbeWalls";
import type { IHumanProbeWall, IHumanProbeWallGap, IHumanProbeWallSide } from "../../conic/AutoMovieHumanEmptyProbeWalls";
import type { AutoMovieHumanEmptyProbes } from "../../../generation/AutoMovieHumanEmptyProbes";

import type { IProbe } from "./IProbe";
import { round } from "./round";

type ISide = AutoMovieHumanEmptyProbes.ISide;

export function split(name: string, a: ISide, b: ISide): IProbe {
  const [first, last]: [number, number] = [
    a.family.knots[0]!,
    a.family.knots.at(-1)!,
  ];
  const derivation: string = `between ${label(a)} and ${label(b)}, walking ${label(a)}'s path from its first station ${round(first)} mm`;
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
    a.family === b.family
      ? aWall
      : prepareHumanProbeWall(b.family);
  const left: IHumanProbeWallSide = {
    wall: aWall,
    reflected: a.reflected,
  };
  const right: IHumanProbeWallSide = {
    wall: bWall,
    reflected: b.reflected,
  };
  const face = (station: number): IHumanProbeWallGap =>
    readFacingHumanProbeWallGap(left, station, right);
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
      derivation: `${derivation}: the first station where the walls stand ${round(found.gap)} mm apart against ${round(found.required)} mm required, ${round(above)} mm`,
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
        : `no station's walls stand far enough apart; the widest stand ${round(widest.gap)} mm apart against ${round(widest.required)} mm required`,
  };
}

/*
 * Station step, mm, at which a gap's walls are first sought along a path
 * before the qualifying station is bisected.
 */
const STEP_MM: number = 1;

/*
 * A side's name: the family's, followed by `.mirror` for the twin.
 */
function label(side: ISide): string {
  return side.reflected ? `${side.family.name}.mirror` : side.family.name;
}
