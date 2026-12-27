import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { bodies } from "../detail-forms/bodies";
import { slab } from "../detail-forms/slab";
import { softPad } from "../detail-forms/softPad";
import { turnedForm } from "../detail-forms/turnedForm";
import { BODY_DRESS } from "./BODY_DRESS";
import { WHEEL_DRESS } from "./WHEEL_DRESS";
import { lens } from "./lens";
import { wheelFace } from "./wheelFace";

/** A mirror's housing, which falls away ahead of the glass on its rear face. */
const housing: IDetailForm.Dress = bodies(
  slab("z", [
    [-0.5, 0, 0.2],
    [0.05, 0.03, 0.25],
    [0.35, 0.16, 0.25],
    [0.5, 0.36, 0.2],
  ]),
);

/** The ball on a gear lever over its collar. */
const knob: IDetailForm.Dress = turnedForm([
  [0.5, 0],
  [0.55, 0.12],
  [0.76, 0.24],
  [0.94, 0.42],
  [1, 0.62],
  [0.9, 0.82],
  [0.6, 0.96],
  [0, 1],
]);

/**
 * What a car's fittings show in high detail. Its bumper is drawn beside the shell that it wraps
 * round, and its sheets and panes stay flat.
 */
export const CAR_DRESS: readonly IDetailForm.Row[] = [
  [/^wheel-/, WHEEL_DRESS.disc],
  [/^hub-/, wheelFace(5)],
  [/^cushion-/, softPad("y")],
  [/^backrest-/, softPad("z")],
  [/^(headlamp|indicator|tail-lamp)-/, lens("z")],
  [/^(mirror-rear|door-mirror)-(housing|driver|passenger)$/, housing],
  [/^steering-rim$/, ROUND_DRESSES.ring],
  [/^gear-knob$/, knob],
  [/^parking-grip$/, WHEEL_DRESS.grip],
  [/^pedal-(accelerator|brake|clutch)$/, BODY_DRESS.treadle],
  [/^(door-handle|rear-door-handle)-/, WHEEL_DRESS.eased],
  [
    /^(console|column-shroud|belt-reel-.*|belt-guide-.*|belt-buckle-.*|door-latch-(driver|passenger|rear-.*))$/,
    BODY_DRESS.cast,
  ],
];
