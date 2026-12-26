import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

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
  [0, 0], [0.8, 0], [1, 0, 0.3], [1, 0, 1.4], [0.72, 0, 2.2], [0.72, 1, -2.2], [1, 1, -1.4], [1, 1, -0.3], [0.8, 1], [0, 1],
]);

/** A wooden handle that swells under the palm. */
const HANDLE = turnedForm([
  [0, 0], [0.7, 0], [0.8, 0.03], [0.82, 0.15], [0.96, 0.4], [1, 0.6], [0.94, 0.82], [0.98, 0.92], [0.9, 0.98], [0.6, 1], [0, 1],
]);

/**
 * The floored ground frame, the lashed arm, the windlass and the bars of a siege engine
 * whose lengths several parts give.
 */
export function drawSiegeEngine(boxed: boolean): readonly Drawing[] {
  const width = quantity<Dimension>("frameWidth");
  const beam = quantity<Dimension>("beam");
  const post = quantity<Dimension>("post");
  const long = quantity<Dimension>("armLength");
  const short = quantity<Dimension>("shortArm");
  const rod = quantity<Dimension>("pinDiameter");
  const butt: Length = scaled(0.5, quantity<Dimension>("buttDiameter"));
  const tip: Length = scaled(0.5, quantity<Dimension>("tipDiameter"));
  const pinLength = quantity<Dimension>("pinLength");
  const travel = quantity<Dimension>("pinTravel");
  const bar = (part: string, dress: IDetailForm.Dress, across: Length, length: Length): Drawing =>
    ({ part, form: dress<Dimension>({ size: { x: across, y: length, z: across } }) });
  const across = difference(width, beam);
  const inside = difference(width, scaled(2, beam));
  const sill = TIMBER<Dimension>({ size: { x: beam, y: beam, z: long } });
  const tie = TIMBER<Dimension>({ size: { x: inside, y: scaled(0.8, beam), z: beam } });
  const board = TIMBER<Dimension>({
    size: { x: inside, y: scaled(0.2, beam), z: scaled(0.97 / FLOOR, long) },
  });
  const frame = [
    ...[0.5, -0.5].map((side) => ({ form: sill, offset: { x: scaled(side, across) } })),
    // The ties lie under the floor at both ends and between the posts.
    ...[0.5, 0, -0.5].map((side) => ({
      form: tie, offset: { y: scaled(-0.1, beam), z: scaled(side, difference(long, beam)) },
    })),
    ...Array.from({ length: FLOOR }, (_, index) => ({
      form: board, offset: { y: scaled(0.4, beam), z: scaled((index + 0.5) / FLOOR - 0.5, long) },
    })),
  ];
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
  const { bar: rounded } = ROUND_DRESSES;
  const axle = quantity<Dimension>("axleDiameter");
  return [
    { part: "base", form: { type: "group", bodies: frame } } as Drawing,
    { part: "arm", form: arm },
    bar("axle", rounded, axle, width),
    ...(boxed ? [bar("counterweight-axle", rounded, axle, quantity("boxSide"))] : []),
    ...[1, -1].map((side) => bar(`release-guide-${side}`, rounded, rod, sum(pinLength, travel))),
    // From the front of the frame to the far end of the guides.
    ...["left", "right"].map((side) => bar(`release-rail-${side}`, rounded, difference(beam, rod),
      sum(scaled(0.5, sum(long, pinLength)), travel))),
    bar("release-crossbar", rounded, difference(beam, rod), beam),
    bar("winch-shaft", rounded, rod, sum(width, post)),
    bar("winch-drum", DRUM, quantity("drumDiameter"), difference(width, scaled(2, post))),
    bar("winch-crank", CRANK, rod, quantity("winchRadius")),
    bar("winch-grip", HANDLE, rod, quantity("crankGrip")),
  ];
}
