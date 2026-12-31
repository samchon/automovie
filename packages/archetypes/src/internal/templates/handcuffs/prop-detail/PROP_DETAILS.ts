import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { edgedForm } from "../detail-forms/edgedForm";
import { flutedKnob } from "../detail-forms/flutedKnob";
import { framed } from "../detail-forms/framed";
import { ribbedForm } from "../detail-forms/ribbedForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import { PROP_DRESSES } from "./PROP_DRESSES";

/** A key that narrows to its top, worked by its depth, which a wide key shares with the others. */
const KEYCAP = edgedForm("y", "z", 0.1, [
  [0, 0],
  [0.3, 0],
  [0.92, 0.07],
  [1, 0.1],
]);

/** The keys and the case of a keyboard. */
const KEYBOARD: readonly IDetailForm.Row[] = [
  [/Cap$/, KEYCAP],
  [/^base$/, FIXTURE_DRESSES.plate],
];

/** What high detail shows of the props that hands and tables hold. Design choices. */
export const PROP_DETAILS = {
  suitcase: [[/^pull$/, APPARATUS_DRESSES.grip], [/^pull-post-/, ROUND_DRESSES.telescope]],
  beverage: [
    // The rolled rim that a mouth or a lid lies on.
    [/^wall$/, ringForm([[0, 0], [1, 0], [1, 0.97], [1.8, 0.974], [2.2, 0.983], [1.8, 0.996], [1, 1], [0, 1]])],
    [/^(sleeve|lidSkirt|spout|rivetPlate)$/, ROUND_DRESSES.easedRing],
    [/^rivet$/, PROP_DRESSES.button],
    [/^pullTab$/, FIXTURE_DRESSES.plate],
  ],
  liddedCase: [[/Latch/, FIXTURE_DRESSES.housing], [/./, JOINERY_DRESSES.board]],
  moldedCrate: [[/^rim-/, FIXTURE_DRESSES.housing], [/./, JOINERY_DRESSES.board]],
  wateringCan: [
    [/^wallUpper$/, ROUND_DRESSES.easedRing],
    [/^rose$/, ringForm([
      [0, 0], [1, 0], [1, 0.7], [1.8, 0.72], [1.8, 0.8], [1, 0.82], [1, 0.9], [1.8, 0.92], [1.8, 1], [0, 1],
    ])],
    [/^rosePlate$/, FIXTURE_DRESSES.plate],
  ],
  mirror: [
    [/^(frame|baseRim|lidRim)$/, ROUND_DRESSES.easedRing],
    [/^(back|pan)$/, FIXTURE_DRESSES.disc],
    [/^hinge(Left|Right|Lid)$/, ROUND_DRESSES.bar],
    [/^(hinge.*Leaf|tab)$/, JOINERY_DRESSES.board],
  ],
  food: [
    [/^flesh$/, turnedForm([
      [0, 0.07], [0.12, 0.03], [0.3, 0], [0.5, 0.03], [0.76, 0.16], [0.94, 0.36], [1, 0.58], [0.95, 0.77],
      [0.78, 0.92], [0.55, 0.985], [0.36, 1], [0.18, 0.97], [0.06, 0.91], [0, 0.88],
    ])],
    // From the thigh to the shank.
    [/^meat$/, turnedForm([
      [0, 0], [0.4, 0.03], [0.72, 0.09], [0.94, 0.2], [1, 0.32], [0.95, 0.46], [0.76, 0.64], [0.52, 0.8],
      [0.4, 0.92], [0.4, 1],
    ])],
  ],
  incenseBurner: [
    [/^wall$/, ringForm([
      [0, 0], [1, 0], [1.6, 0.25], [1.8, 0.5], [1.5, 0.72], [1, 0.84], [1, 0.9], [1.7, 0.94], [1.7, 1], [0, 1],
    ])],
    [/^foot/, turnedForm([[0.8, 0], [1, 0.1], [1, 0.25], [0.66, 0.5], [0.8, 0.8], [1, 0.92], [1, 1]])],
  ],
  vacuumCleaner: [
    [/^wheel/, PROP_DRESSES.wheel],
    [/^axle/, ROUND_DRESSES.bar],
    [/^knuckle$/, APPARATUS_DRESSES.beadedBar],
    [/^wand$/, turnedForm([
      [1, 0], [1, 0.42], [1.14, 0.425], [1.18, 0.435], [1.18, 0.475], [1.14, 0.485], [0.9, 0.49], [0.9, 1],
    ])],
    [/^canister$/, turnedForm([
      [0.86, 0], [0.95, 0.02], [1, 0.05], [1, 0.5], [0.96, 0.505], [0.96, 0.525], [1, 0.53], [1, 0.86], [0.96, 0.865],
      [0.96, 0.885], [1, 0.89], [1, 0.95], [0.95, 0.98], [0.86, 1],
    ])],
    [/^(neck|triggerHousing|canisterMount|trigger)/, FIXTURE_DRESSES.housing],
  ],
  mouse: [[/^wheelRim$/, ROUND_DRESSES.knurled]],
  monitor: [
    [/^base$/, APPARATUS_DRESSES.sheetY, "any"],
    [/^tiltHead$/, FIXTURE_DRESSES.housing, "any"],
    [/^crossbar$/, JOINERY_DRESSES.board, "any"],
    [/^sleeve$/, ROUND_DRESSES.easedRing],
    [/cap$/i, PROP_DRESSES.button],
    // The back of the shell goes over into its sides, and the frame's front edge is eased.
    [/panel/i, workedEdge("z", [[0, 0.12], [0.04, 0.05], [0.12, 0], [1, 0]])],
    [/frame/i, FIXTURE_DRESSES.front],
  ],
  keyboard: KEYBOARD,
  earbuds: [
    // The contact at the foot of the stem lies under a ring.
    [/^stem$/, turnedForm([
      [0.6, 0], [0.94, 0, 0.2], [1, 0, 0.5], [1, 0, 1.4], [0.93, 0, 1.46], [0.93, 0, 1.66], [1, 0, 1.72], [1, 1],
    ])],
    [/^deck$/, FIXTURE_DRESSES.plate],
  ],
  gamepad: [
    [/^button\w+Cap$/, PROP_DRESSES.button],
    [/Ring$/, ROUND_DRESSES.easedRing],
    // The thumb lies in the dish of a stick.
    [/^(left|right)Cap$/, turnedForm([
      [0.7, 0], [0.92, 0.4], [1, 0.6], [1, 0.86], [0.95, 1], [0.82, 1], [0.7, 0.84], [0.3, 0.74], [0, 0.72],
    ])],
    [/^dPad/, JOINERY_DRESSES.board, "any"],
  ],
  headphones: [
    // From the outer face to the pad: a rim round a sunk disc, and the seam of the shell.
    [/^cup/, turnedForm([
      [0, 0.08], [0.56, 0.08], [0.6, 0], [0.78, 0], [0.82, 0.03], [0.96, 0.22], [1, 0.34], [1, 0.62],
      [0.96, 0.64], [0.96, 0.68], [1, 0.7], [1, 1],
    ])],
    [/^sleeve/, ROUND_DRESSES.bar],
    [/^arm/, JOINERY_DRESSES.pull],
  ],
  payment: [
    [/^card$/, FIXTURE_DRESSES.plate],
    // The contacts of a chip lie in two rows of four.
    [/^chip$/, framed("z", { wide: 0.12 }, false, [2, 4]), "any"],
    [/^pin(\w*Cap)?$/, KEYCAP, "any"],
    [/^(base|deck|paperCover|tearBar)$/, JOINERY_DRESSES.board, "any"],
    [/^keypad$/, JOINERY_DRESSES.board],
    [/^chipGuide$/, FIXTURE_DRESSES.plate],
  ],
  presentation: [
    [/^backing$/, FIXTURE_DRESSES.plate],
    [/^barrel$/, turnedForm([[0.86, 0], [1, 0, 0.14], [1, 1, -0.6], [0.9, 1, -0.5], [0.9, 1, -0.3], [1, 1, -0.2], [1, 1]])],
    [/^tip$/, turnedForm([[1, 0], [1, 0.35], [0.8, 0.7], [0.45, 0.94], [0, 1]])],
    [/^wall$/, flutedKnob(18, 0.95)],
    [/^end$/, FIXTURE_DRESSES.disc],
    [/^nose$/, ROUND_DRESSES.easedRing],
    [/^thumbKey$/, PROP_DRESSES.button],
  ],
  productionGear: [
    [/^(slate|lowerStick|clapStick|tiltPlate|camera|viewfinder|focusTab)$/, JOINERY_DRESSES.board, "any"],
    [/^hingeBolt$/, PROP_DRESSES.button],
    [/^(outerTube|lensHood)$/, ROUND_DRESSES.easedRing],
    [/^(lower|upper)Sleeve$/, PROP_DRESSES.gripSleeve],
    [/^(lockCollar|headBase)$/, ROUND_DRESSES.knurled],
    [/^ring$/, ribbedForm(48, [[0, 0], [0.2, 1], [0.5, 1], [0.7, 0]], [
      [0, 0.95, 0.95], [0.1, 0.95, 1], [0.9, 0.95, 1], [1, 0.95, 0.95],
    ])],
    [/^capsule$/, APPARATUS_DRESSES.beadedBar],
    [/^(tiltDrum|hub)$/, ROUND_DRESSES.bar],
    [/^lens$/, PROP_DRESSES.ringedGrip],
    [/^handleSleeve$/, APPARATUS_DRESSES.grip],
  ],
  stylus: [
    [/^eraser$/, turnedForm([[0, 0], [0.5, 0, 0.12], [0.86, 0, 0.4], [1, 0, 0.8], [1, 0.9], [0.92, 0.92], [0.92, 1]])],
    [/^nose$/, turnedForm([[0, 0], [0.1, 0.01], [0.16, 0.06], [0.2, 0.16], [0.26, 0.17], [1, 0.96], [1, 1]]), "any"],
    [/^button$/, FIXTURE_DRESSES.housing],
  ],
  watch: [
    [/^case$/, APPARATUS_DRESSES.sheetY],
    [/^buckle$/, framed("y", { wide: 0.5 })],
  ],
  handcuffs: [
    // The cheeks beside the slot are thin plates, so the edge is told in metres.
    [/Box$/, { type: "finish", bodies: [{ form: { type: "edge", stations: [[0, 0.0003], [0.02, 0], [0.98, 0], [1, 0.0003]] } }] }],
    [/Pivot$/, ROUND_DRESSES.bar],
  ],
  medal: [[/^disc$/, ROUND_DRESSES.rimmedDisc]],
  spectacles: [
    [/^(left|right)Rim$/, workedEdge("wall", [[0, 0.12], [0.2, 0], [0.8, 0], [1, 0.12]])],
    [/^(left|right)TempleEnd$/, JOINERY_DRESSES.pull],
    [/^bridge$/, turnedForm([[1, 0], [0.84, 0.2], [0.78, 0.5], [0.84, 0.8], [1, 1]])],
  ],
  atlatl: [
    // A board whose edges are planed round, with a hollow on each side for the fingers.
    [/^shaft$/, edgedForm("y", "z", 0.4, [
      [0, 0.2], [0, 0, 0.3], [0.06, 0], [0.1, 0.3], [0.16, 0.3], [0.2, 0], [1, 0, -0.3], [1, 0.2],
    ])],
    [/^spur$/, FIXTURE_DRESSES.plate],
  ],
  spongeRammer: [
    [/^rammer$/, turnedForm([[0.9, 0], [1, 0.05], [1, 0.72], [0.9, 0.76], [0.94, 0.86], [0.7, 0.98], [0.7, 1]])],
    [/^staff$/, JOINERY_DRESSES.pull],
    // Looped wool in rows round the block.
    [/^sponge$/, flutedKnob(28, 0.9)],
  ],
  handspike: [[/^stop$/, ROUND_DRESSES.bar], [/^strap$/, ROUND_DRESSES.easedRing]],
  worm: [[/^staff$/, JOINERY_DRESSES.pull]],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
