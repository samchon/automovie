import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_DIGIT_TURNS } from "./HUMAN_DIGIT_TURNS";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanNail } from "./IHumanNail";
import type { layHumanDigitSkin } from "./layHumanDigitSkin";

/** Evaluate the same buried root and nail bed at an arbitrary bearing. */
export function readHumanDigitPoint(
  tube: IHumanLimbTube,
  nail: IHumanNail,
  law: layHumanDigitSkin.ILaw,
): (place: number, turn: number, bare?: AutoMovieVector3Tuple) => AutoMovieVector3Tuple {
  const offsets = HUMAN_DIGIT_TURNS.map(law.offsetAt);
  const distances = new Float64Array(offsets.length);
  const normals: (AutoMovieVector3Tuple | undefined)[] = [];
  const turns: number[] = [];
  const indices: number[] = [];
  let station: number | undefined;
  let share: number = 0;
  let before: boolean = true;
  let first: number = -1;
  let prepared: boolean = false;
  // A stride probe or a single material address needs only one
  // normal. Batch the remaining bearings on a second bank request.
  const prepare = (place: number): void => {
    indices.length = 0;
    turns.length = 0;
    for (let i = 0; i < offsets.length; ++i) {
      if (i === first) continue;
      const distance: number = law.distance(share, offsets[i]!);
      distances[i] = distance;
      normals[i] = undefined;
      if (distance >= law.beyond) continue;
      turns.push(HUMAN_DIGIT_TURNS[i]!);
      indices.push(i);
    }
    const row = nail.out.row!(place, turns);
    for (let i = 0; i < indices.length; ++i) normals[indices[i]!] = row[i]!;
    prepared = true;
  };
  return (place: number, turn: number, bare = tube.at(place, turn)): AutoMovieVector3Tuple => {
    if (!Object.is(station, place)) {
      station = place;
      share = law.shareAt(place);
      before = law.beforeBank(share);
      first = -1;
      prepared = false;
    }
    if (before) return law.lay(place, turn, bare, share, law.beyond, undefined);
    const i: number = turn * HUMAN_DIGIT_TURNS.length / 360;
    if (HUMAN_DIGIT_TURNS[i] !== turn || !nail.out.row) {
      const off: number = law.distance(share, law.offsetAt(turn));
      return law.lay(place, turn, bare, share, off, off < law.beyond ? nail.out(place, turn) : undefined);
    }
    if (!prepared && i !== first) {
      const distance: number = law.distance(share, offsets[i]!);
      if (distance >= law.beyond) return law.lay(place, turn, bare, share, law.beyond, undefined);
      if (first < 0) {
        first = i;
        distances[i] = distance;
        normals[i] = nail.out(place, turn);
      } else prepare(place);
    }
    return law.lay(place, turn, bare, share, distances[i]!, normals[i]);
  };
}
