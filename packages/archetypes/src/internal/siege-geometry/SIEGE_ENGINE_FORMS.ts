import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedForm } from "../detail-forms/easedForm";
import { turnedForm } from "../detail-forms/turnedForm";

const TIMBER = easedForm(0.05);

/** Boards that floor the ground frame. */
const FLOOR = 12;

/** Forms of a siege engine whose parts its dress does not name. */
export const SIEGE_ENGINE_FORMS = {
  /** The ground frame, as high as its beams: two sills, three ties and the floor over them. */
  frame: {
    type: "finish",
    unit: "y",
    bodies: [
      ...([1, -1] as const).map((side) => ({
        form: TIMBER, size: { x: [0, 1] as const }, at: { x: [side, -side] as const },
      })),
      // The ties lie under the floor at both ends and between the posts.
      ...([1, 0, -1] as const).map((side) => ({
        form: TIMBER,
        size: { x: [1, -2] as const, y: 0.8, z: [0, 1] as const },
        at: { y: -0.2, z: [side, -side] as const },
      })),
      {
        form: TIMBER,
        size: { x: [1, -2], y: 0.2, z: quotient<never>(0.97, FLOOR) },
        at: { y: 0.8, z: difference<never>(quotient<never>(1, FLOOR), 1) },
        repeat: { type: "row", count: FLOOR, step: { z: quotient<never>(2, FLOOR) } },
      },
    ],
  },

  /** Two flanges and the barrel between them, on whose middle the rope lies in turns. */
  drum: turnedForm([
    [0, 0], [0.96, 0], [1, 0.01], [1, 0.05], [0.96, 0.06], [0.7, 0.06], [0.7, 0.3],
    ...Array.from({ length: 10 }, (_, turn): IDetailForm.Meridian<IDetailForm.Length<never>> => [
      [0.72, sum<never>(0.3, scaled<never>(0.04, turn))], [0.8, sum<never>(0.312, scaled<never>(0.04, turn))], [0.8, sum<never>(0.328, scaled<never>(0.04, turn))],
    ]).flat(),
    [0.7, 0.7], [0.7, 0.94], [0.96, 0.94], [1, 0.95], [1, 0.99], [0.96, 1], [0, 1],
  ]),

  /** A forged bar that swells to an eye at the shaft and at the grip. */
  crank: turnedForm([
    [0, 0],
    [0.8, 0],
    [1, 0, 0.3],
    [1, 0, 1.4],
    [0.72, 0, 2.2],
    [0.72, 1, -2.2],
    [1, 1, -1.4],
    [1, 1, -0.3],
    [0.8, 1],
    [0, 1],
  ]),

  /** A wooden handle that swells under the palm. */
  handle: turnedForm([
    [0, 0],
    [0.7, 0],
    [0.8, 0.03],
    [0.82, 0.15],
    [0.96, 0.4],
    [1, 0.6],
    [0.94, 0.82],
    [0.98, 0.92],
    [0.9, 0.98],
    [0.6, 1],
    [0, 1],
  ]),
} as const satisfies Readonly<Record<string, IDetailForm.Dress>>;
