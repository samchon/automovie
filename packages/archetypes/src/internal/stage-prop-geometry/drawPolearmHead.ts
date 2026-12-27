import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { bladeSection } from "./bladeSection";

type Dimension = AutoMovieArchetypePolearm.Dimension;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const diameter = quantity<Dimension>("diameter");
const neck = quantity<Dimension>("neckWidth");
const socket = quantity<Dimension>("socketLength");
const width = quantity<Dimension>("headWidth");
const point = quantity<Dimension>("pointWidth");
const blade = difference(quantity<Dimension>("headLength"), socket);
const widest = quotient(
  difference(quantity<Dimension>("bladeWidest"), socket),
  blade,
);

/** A size at a share of the way from one to another. */
const between = (share: number, from: Length, to: Length): Length =>
  sum(scaled(1 - share, from), scaled(share, to));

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
 */
export function drawPolearmHead(): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[] {
  const station = (at: Length, wide: Length) => ({
    at,
    section: bladeSection<Dimension>(
      {
        operator: "*",
        left: quantity<Dimension>("headThickness"),
        right: quotient(wide, width),
      },
      wide,
      0.36,
    ),
  });
  return [
    {
      part: "socket",
      form: Sketch.revolve<Dimension>(
        SOCKET.map(([height, taper, proud]) => ({
          x: scaled(0.5 * proud, between(taper, diameter, neck)),
          y: scaled(height, socket),
        })),
      ),
    },
    {
      part: "head",
      form: Sketch.sweep<Dimension>({
        spine: {
          points: [
            { x: 0, y: 0, z: 0 },
            { x: 0, y: blade, z: 0 },
          ],
          normal: { x: 0, y: 0, z: 1 },
        },
        walls: "smooth",
        stations: [
          ...OPENING.map(([share, open]) => station(scaled(share, widest), between(open, neck, width))),
          ...CLOSING.map(([share, closed]) => station(between(share, widest, 1), between(closed, width, point))),
        ],
      }),
    },
  ];
}
