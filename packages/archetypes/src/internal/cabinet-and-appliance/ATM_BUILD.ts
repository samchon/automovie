import type { AutoMovieArchetypeAtm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";

/**
 * The build of a cash machine.
 *
 * @reference NCR SelfServ 32 Site Preparation B006-6585-B000,
 *   https://tranact.com/pdf/NCR-SS32-Site-Prep.pdf: the shelf 763 mm up and 174
 *   mm out (p. 9); the heights from the base and the depths from the shelf's
 *   front of the No. 5 key, the slots and the screen (pp. 14-15); the slots'
 *   straight distances from the No. 5 key on the front elevation and the side
 *   their clock positions give (pp. 17-18). The screen's sides are those of its
 *   381 mm diagonal at 4:3, the shape of a 1024 by 768 panel. Everything else is
 *   authored: a slot's opening is a card's 86 mm, a note's length or a receipt's
 *   roll with room.
 */
export const ATM_BUILD: AutoMovieArchetypeAtm.IBuild = {
  cabinetColor: "#b3202a",
  screenColor: "#1d2a38",
  fittingColor: "#55595f",
  keyColor: "#c9ccd0",
  bezelColor: "#2c2f33",
  density: 400,
  fittingDensity: MATERIAL_DENSITIES.abs,
  pocket: 0.1,
  bezel: 0.012,
  shelf: { top: 0.763, out: 0.174, thickness: 0.03 },
  keypad: {
    height: 0.786,
    depth: 0.089,
    pitch: 0.019,
    cap: 0.014,
    proud: 0.004,
    travel: 0.002,
    margin: 0.006,
    keys: [
      { id: "key1", column: -1, row: -1 },
      { id: "key2", column: 0, row: -1 },
      { id: "key3", column: 1, row: -1 },
      { id: "key4", column: -1, row: 0 },
      { id: "key5", column: 0, row: 0 },
      { id: "key6", column: 1, row: 0 },
      { id: "key7", column: -1, row: 1 },
      { id: "key8", column: 0, row: 1 },
      { id: "key9", column: 1, row: 1 },
      { id: "key0", column: 0, row: 2 },
      { id: "keyCancel", column: 2, row: -1, color: "#b3202a" },
      { id: "keyClear", column: 2, row: 0, color: "#d8b23a" },
      { id: "keyEnter", column: 2, row: 1, color: "#4f9a5b" },
    ],
  },
  slots: {
    cardReader: {
      side: 1,
      fromKey: 0.388,
      y: 1.039,
      depth: 0.152,
      width: 0.09,
      height: 0.006,
    },
    cash: {
      side: -1,
      fromKey: 0.152,
      y: 0.822,
      depth: 0.152,
      width: 0.17,
      height: 0.02,
    },
    receipt: {
      side: 1,
      fromKey: 0.472,
      y: 1.154,
      depth: 0.17,
      width: 0.085,
      height: 0.006,
    },
  },
  screen: { y: 1.126, depth: 0.244, width: 0.3048, height: 0.2286 },
};
