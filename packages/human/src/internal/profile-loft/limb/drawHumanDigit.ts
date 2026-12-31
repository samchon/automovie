import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { DIGIT_EXIT } from "../shared-topology/DIGIT_EXIT";
import { HUMAN_DIGIT_DETAIL } from "./HUMAN_DIGIT_DETAIL";
import { HUMAN_DIGIT_TURNS } from "./HUMAN_DIGIT_TURNS";
import type { IHumanBandFindings } from "./IHumanBandFindings";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanNail } from "./IHumanNail";
import { attachHumanProfile } from "./attachHumanProfile";
import { drawHumanNail } from "./drawHumanNail";
import { drawHumanTube } from "./drawHumanTube";
import { humanReliefPlaces } from "./humanReliefPlaces";
import { layHumanDigitSkin } from "./layHumanDigitSkin";
import { layHumanNail } from "./layHumanNail";
import { readHumanDigitPoint } from "./readHumanDigitPoint";
import { sketchHumanDigitRelief } from "./sketchHumanDigitRelief";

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
  form: IHumanDigitForm, tube: IHumanLimbTube, detail?: number,
  findings?: IHumanBandFindings,
  accuracyMm?: number,
): {
  readonly skin: IHumanSkinSketch;
  readonly nail: IHumanSkinSketch;
  readonly extensor: IHumanSkinSketch;
  readonly crease: IHumanSkinSketch;
};
export function drawHumanDigit(
  form: IHumanDigitForm, tube: IHumanLimbTube, detail: number, findings: IHumanBandFindings,
  accuracyMm: number | undefined, use: "shaft",
): { readonly skin: IHumanSkinSketch; readonly nail: IHumanSkinSketch };
export function drawHumanDigit(
  form: IHumanDigitForm, tube: IHumanLimbTube, detail: number = HUMAN_DIGIT_DETAIL,
  findings?: IHumanBandFindings,
  accuracyMm?: number, use?: "shaft",
): {
  readonly skin: IHumanSkinSketch;
  readonly nail: IHumanSkinSketch;
  readonly extensor?: IHumanSkinSketch;
  readonly crease?: IHumanSkinSketch;
} {
  const nail: IHumanNail = layHumanNail(form, tube);
  const step: number = STEP * Math.min(1, detail / HUMAN_DIGIT_DETAIL);
  const joints: number[] = form.joints.slice(2).map((_, i) => i + 2);
  const girth: number | undefined = form.ring === undefined ? undefined : form.skin.stations[form.ring]?.place;
  const at = readHumanDigitPoint(tube, nail, layHumanDigitSkin(tube, nail));
  const plate: IHumanSkinSketch = drawHumanNail(nail, tube, detail / 2, use);
  // The common web ends at the shaft. Only a custom band reaching the
  // free digit needs its own contact sections beyond that shared rim.
  const band = tube.reach.band;
  const exit = findings?.node === "thumb" ? 1.15 : DIGIT_EXIT;
  const shared = use === "shaft" && (!band || Math.max(band.from, band.to) < exit);
  const relief = use === "shaft" ? undefined : sketchHumanDigitRelief(form, { ...tube, at });
  const sketch = shared
    ? drawHumanTube.courses(tube, HUMAN_DIGIT_TURNS, step, detail, at)
    : drawHumanTube({ reach: tube.reach, at }, HUMAN_DIGIT_TURNS, step, detail, at, [
      ...form.skin.stations.map(({ place }) => place), ...joints,
      1, DIGIT_EXIT, ...(tube.supports ?? []), ...plate.nail!.places,
      ...(relief ? humanReliefPlaces(relief.extensor, relief.crease) : []),
    ], true, findings, accuracyMm);
  return {
    skin: attachHumanProfile({
      ...sketch,
      digitStations: { joints, ...(girth === undefined ? {} : { girth }) },
      half: tube.girdle,
    }, {
      at, frame: tube.frame, placeOf: tube.placeOf, reach: tube.reach, tapes: tube.tapes,
    }),
    nail: { ...plate, half: nail.wide },
    ...relief,
  };
}
