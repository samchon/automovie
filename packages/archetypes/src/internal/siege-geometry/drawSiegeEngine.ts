import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { easedForm } from "../detail-forms/easedForm";
import { turnedForm } from "../detail-forms/turnedForm";

type Dimension = AutoMovieArchetypeSiegeEngine.Dimension;
type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>;
type Length = IDetailForm.Length<Dimension>;

const TIMBER = easedForm(0.05);

/** Boards that floor the ground frame. */
const FLOOR = 12;

/** The ground frame, as high as its beams: two sills, three ties and the floor over them. */
const FRAME: IDetailForm.Dress = {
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
      size: { x: [1, -2], y: 0.2, z: 0.97 / FLOOR },
      at: { y: 0.8, z: 1 / FLOOR - 1 },
      repeat: { type: "row", count: FLOOR, step: { z: 2 / FLOOR } },
    },
  ],
};

/** The lashings of the arm: shares of its long end, and the turns of each. */
const LASHED = [0.12, 0.3, 0.5, 0.72, 0.94] as const;
const TURNS = 4;

/** Two flanges and the barrel between them, on whose middle the rope lies in turns. */
const DRUM = turnedForm([
  [0, 0], [0.96, 0], [1, 0.01], [1, 0.05], [0.96, 0.06], [0.7, 0.06], [0.7, 0.3],
  ...Array.from({ length: 10 }, (_, turn): IDetailForm.Meridian => [
    [0.72, 0.3 + 0.04 * turn], [0.8, 0.312 + 0.04 * turn], [0.8, 0.328 + 0.04 * turn],
  ]).flat(),
  [0.7, 0.7], [0.7, 0.94], [0.96, 0.94], [1, 0.95], [1, 0.99], [0.96, 1], [0, 1],
]);

/** A forged bar that swells to an eye at the shaft and at the grip. */
const CRANK = turnedForm([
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
]);

/** A wooden handle that swells under the palm. */
const HANDLE = turnedForm([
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
]);

/**
 * The floored ground frame, the lashed arm, the windlass and the bars of a siege engine
 * whose lengths several parts give.
 */
export function drawSiegeEngine(boxed: boolean): readonly Drawing[] {
  const long = quantity<Dimension>("armLength");
  const short = quantity<Dimension>("shortArm");
  const butt: Length = scaled(0.5, quantity<Dimension>("buttDiameter"));
  const tip: Length = scaled(0.5, quantity<Dimension>("tipDiameter"));
  const arm = Sketch.revolve<Dimension>([
    { x: 0, y: scaled(-1, short) },
    { x: scaled(0.9, butt), y: scaled(-1, short) },
    { x: butt, y: difference(scaled(0.1, butt), short) },
    { x: butt, y: 0 },
    ...LASHED.flatMap((share) => {
      const wood = sum(scaled(1 - share, butt), scaled(share, tip));
      return Array.from({ length: TURNS + 1 }, (_, turn) => {
        const at = (rise: number) => sum(scaled(share, long), scaled(0.12 * (turn + rise - 0.5 * TURNS), wood));
        return turn === TURNS
          ? [{ x: wood, y: at(0) }]
          : [{ x: wood, y: at(0) }, { x: scaled(1.05, wood), y: at(0.3) }, { x: scaled(1.05, wood), y: at(0.7) }];
      }).flat();
    }),
    { x: tip, y: difference(long, scaled(0.1, tip)) },
    { x: scaled(0.9, tip), y: long },
    { x: 0, y: long },
  ]);
  return [
    { part: "base", form: FRAME },
    { part: "arm", form: arm },
    ...[
      "axle", ...(boxed ? ["counterweight-axle"] : []), "release-guide-1", "release-guide--1",
      "release-rail-left", "release-rail-right", "release-crossbar", "winch-shaft",
    ].map((part) => ({ part, form: ROUND_DRESSES.bar })),
    { part: "winch-drum", form: DRUM },
    { part: "winch-crank", form: CRANK },
    { part: "winch-grip", form: HANDLE },
  ];
}
