import { MEASURE } from "../authored-measures/MEASURE";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import type { ISiegeEngineSizes } from "./ISiegeEngineSizes";

type Measure = IObjectPart.Measure;

const { plus, less, times, sine, cosine } = MEASURE;

/**
 * The release of a siege engine: a trestle ahead of the ground frame, and on the move `pin` a
 * rod on a bar between the trestle's guides, whose drawbar reaches the tip of the cocked arm.
 */
export function siegeRelease(
  size: ISiegeEngineSizes,
  matters: Readonly<Record<"wood" | "iron", Pick<IObjectPart.IPiece, "matter" | "color">>>,
): Readonly<Record<string, IObjectPart.IPiece>> {
  const { armLength: long, beam, pin } = size;
  const iron = { ...matters.iron, on: "pin" } as const;
  const bar = { drawing: ROUND_DRESSES.bar } as const;
  const half: Measure = times(0.5, beam);
  const rail: Measure = less(half, pin);
  const guide: Measure = plus(size.pinLength, size.pinTravel);
  const start: Measure = less(long, times(0.5, size.pinLength));
  const end: Measure = plus(start, guide);
  const front: Measure = times(0.5, long);
  const bed: Measure = plus(half, pin);
  const sides = [
    ["left", 1],
    ["right", -1],
  ] as const;
  return {
    ...Object.fromEntries(
      sides.flatMap(([side, sign]): readonly (readonly [string, IObjectPart.IPiece])[] => [
        [
          // The beds leave a gap for the drawbar.
          `release-bed-${side}`,
          boxPiece([bed, times(2, pin), guide], {
            ...matters.wood,
            at: [
              times(sign, plus(pin, times(0.5, bed))),
              less(beam, times(2, pin)),
              plus(start, times(0.5, guide)),
            ],
          }),
        ],
        [
          `release-guide-${side}`,
          {
            ...rodPiece(pin, guide, {
              ...matters.iron,
              at: [times(sign, bed), beam, plus(start, times(0.5, guide))],
              turn: OBJECT_TURNS.Y_TO_POS_Z,
            }),
            ...bar,
          },
        ],
        [
          `release-rail-${side}`,
          {
            ...rodPiece(rail, less(end, front), {
              ...matters.wood,
              at: [times(sign, half), half, times(0.5, plus(front, end))],
              turn: OBJECT_TURNS.Y_TO_POS_Z,
            }),
            ...bar,
          },
        ],
      ]),
    ),
    "release-crossbar": {
      ...rodPiece(rail, beam, {
        ...matters.wood,
        at: [0, half, end],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
      ...bar,
    },
    "release-carriage": rodPiece(pin, beam, {
      ...iron,
      at: [0, beam, long],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
    }),
    "release-pin": rodPiece(pin, size.pinLength, {
      ...iron,
      at: [0, beam, long],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    }),
    "release-link": rodBetween(
      pin,
      [0, beam, long],
      [
        0,
        less(size.axleHeight, times(long, sine(size.cocked))),
        times(long, cosine(size.cocked)),
      ],
      iron,
    ),
  };
}
