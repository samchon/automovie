import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedWall } from "../detail-forms/turnedWall";
import { TABLEWARE_WALL } from "./TABLEWARE_WALL";

type Dimension = AutoMovieArchetypeTableware.Dimension;
type Length = IDetailForm.Length<Dimension>;
type Drawings = AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"];

/** A quarter of a round corner from the first side to the next one. */
const CORNER: readonly (readonly [number, number])[] = [
  [1, 0],
  [0.924, 0.383],
  [0.707, 0.707],
  [0.383, 0.924],
  [0, 1],
];

/** The four corners in order, the sides that each lies on and which way its quarter runs. */
const QUARTERS = [
  [1, 1, CORNER],
  [-1, 1, [...CORNER].reverse()],
  [-1, -1, CORNER],
  [1, -1, [...CORNER].reverse()],
] as const;

/** Shares of a platter's height, of the way from its foot to its rim, and of its wall that its lip gives way. */
const LIP: readonly (readonly [at: number, share: number, drawn: number])[] =
  [
    [0, 0, 0],
    [0.4, 0.34, 0],
    [0.86, 0.93, 0],
    [0.94, 1, 0],
    [1, 1, 0.3],
  ];

const [height, thickness] = [
  quantity<Dimension>("height"),
  quantity<Dimension>("thickness"),
];

/** A flat piece that stands on a foot ring and goes over in a curve from its floor to a round lip. */
export function detailTableware(
  outline: AutoMovieArchetypeTableware.IForm["outline"],
): Drawings {
  return outline === "round"
    ? [
        { part: "well", form: footRing() },
        {
          part: "plate",
          form: turnedWall<Dimension>({
            foot: TABLEWARE_WALL.round.foot.x,
            rim: TABLEWARE_WALL.round.rim.x,
            wall: TABLEWARE_WALL.round.wall.x,
            height,
            rows: [
              [0, 0],
              [0.12, 0.06],
              [0.4, 0.34],
              [0.75, 0.72],
            ],
          }),
        },
      ]
    : [{ part: "plate", form: platterWall() }];
}

/** The floor of a round piece, hollow below between its middle and the ring that it stands on. */
function footRing(): Drawings[number]["form"] {
  const { foot, wall, lean } = TABLEWARE_WALL.round;
  const inside = difference(foot.x, wall.x);
  const row = (radius: number, up: number) => ({
    x: scaled(radius, inside),
    y: scaled(up, thickness),
  });
  return AutoMovieArchetypeSketch.revolve<Dimension>([
    row(0, 0.4),
    row(0.8, 0.4),
    row(0.86, 0.3),
    row(0.88, 0.04),
    row(0.9, 0),
    row(1, 0),
    { x: sum(inside, lean.x), y: thickness },
    row(0, 1),
  ]);
}

/** The wall of a rectangular piece with round corners and a round lip. */
function platterWall(): Drawings[number]["form"] {
  const { foot, rim, wall } = TABLEWARE_WALL.rectangular;
  const corner = quantity<Dimension>("corner");
  /** An outline with round corners, seen with Z to the right and X up. */
  const ring = (half: (axis: "x" | "z") => Length) => {
    const [z, x] = [
      difference(half("z"), corner),
      difference(half("x"), corner),
    ];
    return {
      type: "polygon" as const,
      points: QUARTERS.flatMap(([right, up, quarter]) =>
        quarter.map(([a, b]) => ({
          x: scaled(right, sum(z, scaled(a, corner))),
          y: scaled(up, sum(x, scaled(b, corner))),
        })),
      ),
    };
  };
  return AutoMovieArchetypeSketch.sweep<Dimension>({
    correspondence: "parameter",
    spine: {
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: height, z: 0 },
      ],
      normal: { x: 0, y: 0, z: 1 },
    },
    stations: LIP.map(([at, share, drawn]) => {
      const outer = (axis: "x" | "z") =>
        sum(scaled(difference<never>(1, share), foot[axis]), scaled(share, rim[axis]));
      return {
        at,
        section: ring((axis) =>
          difference(outer(axis), scaled(drawn, wall[axis])),
        ),
        holes: [
          ring((axis) => difference(outer(axis), scaled(difference<never>(1, drawn), wall[axis]))),
        ],
      };
    }),
  });
}
