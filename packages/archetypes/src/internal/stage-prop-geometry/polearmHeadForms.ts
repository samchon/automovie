import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { bladeSection } from "./bladeSection";

/** The sizes of a head that its drawn form reads, metres. */
type Size =
  | "diameter"
  | "neckWidth"
  | "socketLength"
  | "headLength"
  | "headWidth"
  | "headThickness"
  | "pointWidth"
  | "bladeWidest";

/** Radius of the socket at shares of its height: a share of the taper and what it stands proud. */
const SOCKET: readonly (readonly [height: number, taper: number, proud: number])[] = [
  [0, 0, 1],
  [0.02, 0, 1.12],
  [0.08, 0, 1.12],
  [0.1, 0.1, 1],
  [0.84, 0.84, 1],
  [0.87, 0.87, 1.2],
  [0.93, 0.93, 1.2],
  [0.96, 0.96, 1],
  [1, 1, 1],
];

/** How far a leaf has opened from the neck to its widest place. */
const OPENING: readonly (readonly [share: number, open: number])[] = [
  [0, 0],
  [0.25, 0.12],
  [0.5, 0.45],
  [0.75, 0.82],
];

/** How far it has closed from there to the point. */
const CLOSING: readonly (readonly [share: number, closed: number])[] = [
  [0, 0],
  [0.25, 0.1],
  [0.5, 0.31],
  [0.75, 0.62],
  [1, 1],
];

/**
 * The socket with the roll at its mouth and the collar under the blade, and the blade as a leaf
 * whose hollow faces leave a rib along its middle.
 *
 * The socket stands on its own origin.
 *
 * @param ends The heights at which the blade starts and ends in its own axes, metres.
 */
export function polearmHeadForms<D extends string>(
  size: Readonly<Record<Size, IDetailForm.Length<D>>>,
  ends: readonly [from: IDetailForm.Length<D>, to: IDetailForm.Length<D>],
): {
  readonly socket: IDetailForm.Form<D>;
  readonly head: IDetailForm.Form<D>;
  readonly profile: readonly { readonly y: IDetailForm.Length<D>; readonly outer: IDetailForm.Length<D> }[];
} {
  const { diameter, neckWidth, socketLength, headWidth, pointWidth } = size;
  const blade = difference<D>(size.headLength, socketLength);
  const widest = quotient<D>(difference<D>(size.bladeWidest, socketLength), blade);
  /** A size at a share of the way from one to another. */
  const between = (
    share: number,
    from: IDetailForm.Length<D>,
    to: IDetailForm.Length<D>,
  ): IDetailForm.Length<D> => sum<D>(scaled<D>(difference<D>(1, share), from), scaled<D>(share, to));
  const station = (at: IDetailForm.Length<D>, wide: IDetailForm.Length<D>) => ({
    at,
    section: bladeSection<D>(
      {
        operator: "*",
        left: size.headThickness,
        right: quotient<D>(wide, headWidth),
      },
      wide,
      0.36,
    ),
  });
  const profile = SOCKET.map(([height, taper, proud]) => ({
    outer: scaled<D>(scaled<D>(0.5, proud), between(taper, diameter, neckWidth)),
    y: scaled<D>(height, socketLength),
  }));
  return {
    profile,
    socket: AutoMovieArchetypeSketch.revolve<D>(profile.map(({ outer, y }) => ({ x: outer, y }))),
    head: AutoMovieArchetypeSketch.sweep<D>({
      spine: {
        points: ends.map((y) => ({ x: 0, y, z: 0 })),
        normal: { x: 0, y: 0, z: 1 },
      },
      walls: "smooth",
      stations: [
        ...OPENING.map(([share, open]) =>
          station(scaled<D>(share, widest), between(open, neckWidth, headWidth))),
        ...CLOSING.map(([share, closed]) =>
          station(between(share, widest, 1), between(closed, headWidth, pointWidth))),
      ],
    }),
  };
}
