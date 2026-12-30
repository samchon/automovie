import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_DIGIT_DETAIL } from "./HUMAN_DIGIT_DETAIL";
import { HUMAN_DIGIT_TURNS } from "./HUMAN_DIGIT_TURNS";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanNail } from "./IHumanNail";
import { drawHumanNail } from "./drawHumanNail";
import { drawHumanTube } from "./drawHumanTube";
import { layHumanDigitSkin } from "./layHumanDigitSkin";
import { layHumanNail } from "./layHumanNail";

/** Maximum spacing of the digit sketches, millimetres. */
const STEP: number = 2.2;

/**
 * Draw a digit of one person round its bones, and its nail. Its root dives into
 * the hand or the foot. The two skins cross there at an angle, so their join
 * rounds the web.
 *
 * @param tube Skin of the digit.
 * @param detail Finest cell of the digit skin in millimetres, scaling sketch spacing and nail cell size.
 */
export function drawHumanDigit(
  form: IHumanDigitForm, tube: IHumanLimbTube, detail: number = HUMAN_DIGIT_DETAIL,
): { readonly skin: IHumanSkinSketch; readonly nail: IHumanSkinSketch } {
  const nail: IHumanNail = layHumanNail(form, tube);
  const law = layHumanDigitSkin(tube, nail);
  const offsets = HUMAN_DIGIT_TURNS.map(law.offsetAt);
  let station: number | undefined;
  let share: number = 0;
  let beforeBank: boolean = true;
  const distances = new Float64Array(offsets.length);
  const normals: (AutoMovieVector3Tuple | undefined)[] = [];
  const prepareBank = (place: number): void => {
    station = place;
    share = law.shareAt(place);
    beforeBank = law.beforeBank(share);
    if (beforeBank) return;
    const turns: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i < offsets.length; ++i) {
      normals[i] = undefined;
      distances[i] = law.distance(share, offsets[i]!);
      if (distances[i]! >= law.beyond) continue;
      turns.push(HUMAN_DIGIT_TURNS[i]!);
      indices.push(i);
    }
    if (turns.length === 0) return;
    const row = nail.out.row?.(place, turns) ?? turns.map((turn) => nail.out(place, turn));
    for (let i = 0; i < indices.length; ++i) normals[indices[i]!] = row[i]!;
  };
  // The row spacing was measured on this same point before the nail was cut.
  const lay = (
    place: number, turn: number, bare: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple => {
    if (!Object.is(place, station)) prepareBank(place);
    if (beforeBank) return law.lay(place, turn, bare, share, law.beyond, undefined);
    const index: number = Math.round(turn * HUMAN_DIGIT_TURNS.length / 360);
    return law.lay(place, turn, bare, share, distances[index]!, normals[index]);
  };
  const step: number = STEP * Math.min(1, detail / HUMAN_DIGIT_DETAIL);
  return {
    skin: {
      ...drawHumanTube(tube, HUMAN_DIGIT_TURNS, step, detail, lay, [], true),
      half: tube.girdle,
    },
    nail: { ...drawHumanNail(nail, tube, detail / 2), half: nail.wide },
  };
}
