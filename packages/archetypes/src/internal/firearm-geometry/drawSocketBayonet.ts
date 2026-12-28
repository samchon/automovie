import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeStageBayonet } from "../../models/weapons/AutoMovieArchetypeStageBayonet";
import { SOCKET_BAYONET_FORM } from "./SOCKET_BAYONET_FORM";

type Dimension = AutoMovieArchetypeStageBayonet.Dimension;
type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>;
type Point = readonly [out: number, along: number];

/** The cosine and sine of 0, 15, 30 and 45 degrees. */
const EIGHTH: readonly Point[] = [
  [1, 0],
  [0.9659, 0.2588],
  [0.866, 0.5],
  [Math.SQRT1_2, Math.SQRT1_2],
];

/** A quarter about the direction in which its wall stands. */
const QUARTER: readonly Point[] = [
  ...EIGHTH.slice(1).reverse().map(([out, along]): Point => [out, -along]),
  ...EIGHTH,
];

const { collar: COLLAR, hollow: HOLLOW, taper: TAPER } = SOCKET_BAYONET_FORM;

/** The round slotted socket and the hollow three-edged blade of a socket bayonet for the stage. */
export function drawSocketBayonet(
  barrelRadius: number,
  { blade, socket, width, back, ridge, wall, gap, slot, slotEnd }: Readonly<AutoMovieArchetypeStageBayonet.IBuild>,
): readonly Drawing[] {
  const bore: number = barrelRadius + gap;
  const middle: number = bore + 0.5 * wall;
  /** A piece of the tube over an arc, seen along the socket, in the frame of a wall that stands along an axis. */
  const piece = (
    [z, x]: Point,
    arcs: readonly [inner: readonly Point[], outer: readonly Point[]],
    [from, to]: readonly [number, number],
    stations: readonly (readonly [at: number, proud: number])[],
  ) => {
    const place = (radius: number, [out, along]: Point) => ({
      x: z * (radius * out - middle) - x * radius * along,
      y: x * (radius * out - middle) + z * radius * along,
    });
    return Sketch.sweep<Dimension>({
      correspondence: "parameter",
      spine: {
        points: [
          { x: 0, y: from, z: 0 },
          { x: 0, y: to, z: 0 },
        ],
        normal: { x: 0, y: 0, z: 1 },
      },
      stations: stations.map(([at, proud]) => ({
        at,
        section: {
          type: "polygon",
          points: [
            ...arcs[1].map((point) => place(bore + wall * (1 + proud), point)),
            ...[...arcs[0]].reverse().map((point) => place(bore, point)),
          ],
        },
      })),
    });
  };
  const half: number = 0.5 * socket;
  const whole = (axis: Point) => piece(
    axis,
    [QUARTER, QUARTER],
    [-half, half],
    COLLAR,
  );
  /** The arc from the slot's edge to the end of the quarter. */
  const beside = (radius: number): Point[] => {
    const edge: number = (0.5 * slot) / radius;
    const start: Point = [Math.sqrt(1 - edge * edge), edge];
    const end = EIGHTH.at(-1)!;
    const sum: Point = [start[0] + end[0], start[1] + end[1]];
    const size: number = Math.sqrt(sum[0] * sum[0] + sum[1] * sum[1]);
    return [start, [sum[0] / size, sum[1] / size], end];
  };
  const mirrored = (arc: readonly Point[]): Point[] => [...arc].reverse().map(
    ([out, along]) => [out, -along],
  );
  const arcs = [beside(bore), beside(bore + wall)] as const;
  const upper: Point = [-1, 0];
  const share: number = COLLAR[2][0] * socket / (socket - slotEnd);
  const slotted = COLLAR.map(([at, proud], index) => [
    index === 1 ? at * socket / (socket - slotEnd) : index === 2 ? share : at, proud,
  ] as const);
  const side: number = 0.5 * width;
  /** Edge, ridge, edge, with a hollow in both faces between them. */
  const section: readonly Point[] = [
    [-back, -side],
    ...HOLLOW.map(([way, left]): Point => [left * (way * ridge - (1 - way) * back), -left * (1 - way) * side]),
    [ridge, 0],
    ...[...HOLLOW].reverse().map(([way, left]): Point => [left * (way * ridge - (1 - way) * back), left * (1 - way) * side]),
    [-back, side],
  ];
  return [
    { part: "socket-left", form: whole([0, 1]) },
    { part: "socket-right", form: whole([0, -1]) },
    { part: "socket-lower", form: whole([1, 0]) },
    {
      part: "socket-upper",
      form: {
        type: "group",
        bodies: [
          {
            form: piece(
              upper,
              [QUARTER, QUARTER],
              [-slotEnd, 0],
              [
                [0, 0],
                [1, 0],
              ],
            ),
          },
          { form: piece(upper, arcs, [-socket, -slotEnd], slotted) },
          {
            form: piece(
              upper,
              [mirrored(arcs[0]), mirrored(arcs[1])],
              [-socket, -slotEnd],
              slotted,
            ),
          },
        ],
      },
    },
    {
      part: "blade",
      form: Sketch.sweep<Dimension>({
        correspondence: "parameter",
        spine: {
          points: [
            { x: 0, y: 0, z: 0 },
            { x: 0, y: blade, z: 0 },
          ],
          normal: { x: 0, y: 0, z: 1 },
        },
        stations: TAPER.map(([at, left]) => ({
          at,
          section: {
            type: "polygon",
            points: section.map(([z, x]) => ({ x: left * z, y: left * x })),
          },
        })),
      }),
    },
  ];
}
