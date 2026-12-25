import {
  AutoMovieGeometrySolidVector as V,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_DIGIT_DETAIL } from "./HUMAN_DIGIT_DETAIL";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanNail } from "./IHumanNail";
import { drawHumanNail } from "./drawHumanNail";
import { drawHumanTube } from "./drawHumanTube";
import { layHumanNail } from "./layHumanNail";
import { sinkHumanLimb } from "./sinkHumanLimb";

/**
 * Points of a sketch and the distance of the sketches, close enough for the fold
 * of the skin round the nail. Then the finest cell of the skin. Millimetres.
 */
const POINTS: number = 48;
const STEP: number = 2.2;

/**
 * The skin rises to a bank round the nail and falls from it to the bed under
 * the plate. Heights count from the bare skin in halves of the plate's breadth,
 * and so do the distances from the nail's middle: where the bank begins, its
 * crest and where the bed is reached. It rises over about a plate's half breadth. Over
 * a shorter way its foot would show as a crease round the nail.
 */
const BANK = { height: 0.06, from: 2.3, crest: 1.25 } as const;
const BED = { depth: 0.28, from: 0.65 } as const;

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
  const [root, edge]: [number, number] = [nail.placeAt(0), nail.placeAt(1)];
  const lay = (place: number, turn: number): AutoMovieVector3Tuple => {
    const bare: AutoMovieVector3Tuple = tube.at(place, turn);
    const { out } = tube.bearing(bare, place);
    const radial: number = V.dot(V.sub(bare, tube.frame(place).origin), out);
    const sunk: AutoMovieVector3Tuple = V.scale(out, -Math.min(sinkHumanLimb(tube, place, turn), 0.65 * Math.max(0, radial)));
    const share: number = (place - root) / (edge - root);
    const off: number = nail.distance(share, (((90 - turn) % 360 + 540) % 360 - 180) / nail.span);
    if (off >= BANK.from) return V.add(bare, sunk);
    const bank: number = BANK.height * (1 - nail.free(share)) * U.smoothstepBetween(0, 1, (BANK.from - off) / (BANK.from - BANK.crest));
    const bed: number = BED.depth * U.smoothstepBetween(0, 1, (BANK.crest - off) / (BANK.crest - BED.from));
    return V.add(bare, V.add(sunk, V.scale(nail.out(place, turn), nail.wide * (bank - bed))));
  };
  const turns: number[] = Array.from({ length: POINTS }, (_, i) => 360 * i / POINTS);
  const step: number = STEP * Math.min(1, detail / HUMAN_DIGIT_DETAIL);
  return {
    skin: { ...drawHumanTube(tube, turns, step, detail, lay), half: tube.girdle },
    nail: { ...drawHumanNail(nail, tube, detail / 2), half: nail.wide },
  };
}
