import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { SCENIC_SHIP_BENCH } from "./SCENIC_SHIP_BENCH";
import { SCENIC_SHIP_PASSAGE } from "./SCENIC_SHIP_PASSAGE";

type Affordance = AutoMovieArchetypeScenicShip.Affordance;
type Dimension = AutoMovieArchetypeScenicShip.Dimension;
type Expr =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
type ShipAnchor = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelAnchor,
  Dimension
>;
type ShipBoxRow = IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension>;
type ShipBarRow = IAutoMovieModelDeclaration.IBind<IBarRow, Dimension>;

const scale = (factor: number, right: Expr): Expr => ({
  operator: "*",
  left: factor,
  right,
});

const add = (left: Expr, right: Expr): Expr => ({
  operator: "+",
  left,
  right,
});

/**
 * An oared ship's benches, inside the walkways, and its fixed oars, which start
 * outside them and hang clear of the water.
 */
export function declareShipOars(): {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>[];
  connections: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >[];
  sites: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<Affordance>,
    Dimension
  >[];
} {
  const bench = SCENIC_SHIP_BENCH;
  const { width, rail, radius } = SCENIC_SHIP_PASSAGE;
  const half: Expr = scale(0.5, { dimension: "beam" });
  const freeboard: Expr = { dimension: "freeboard" };
  const length: Expr = { dimension: "length" };
  const wood = { color: "#ad7d4e" };
  const rows = ([0, 1, 2, 3] as const).flatMap((index) =>
    (
      [
        ["port", 1],
        ["starboard", -1],
      ] as const
    ).map(([label, side]) => {
      const z: Expr = scale([-0.19, -0.09, 0.09, 0.19][index]!, length);
      const place = (
        x: Expr,
        y: Expr,
        aft: number = 0,
      ): ShipAnchor => ({
        part: null,
        offset: {
          x: scale(side, x),
          y,
          z: aft === 0 ? z : { operator: "-", left: z, right: aft },
        },
      });
      return {
        id: `rower-${label}-${index}` as const,
        seat: place(
          { operator: "-", left: half, right: width + bench.width / 2 },
          add(freeboard, bench.height),
        ),
        // The oar rests on its stanchion's middle.
        lock: { part: `oar-stanchion-rower-${label}-${index}` } as ShipAnchor,
        blade: place(add(half, 1.2), 0.16, 0.25),
        foot: place(half, freeboard),
        head: place(half, add(freeboard, rail)),
      };
    }),
  );
  const boxes = declareBoxes<Dimension>(
    rows.flatMap(({ id, seat, blade }): ShipBoxRow[] => [
      {
        id: `bench-${id}`,
        size: [bench.width, bench.thickness, bench.depth],
        on: seat,
        by: { y: "max" },
        surface: "wood",
        ...wood,
      },
      {
        id: `bench-support-${id}`,
        size: [
          bench.width * 0.55,
          bench.height - bench.thickness,
          bench.depth * 0.5,
        ],
        on: { part: `bench-${id}`, align: { y: "min" } },
        by: { y: "max" },
        color: "#715338",
      },
      {
        id: `blade-${id}`,
        size: [0.38, 0.07, 0.17],
        on: blade,
        ...wood,
      },
    ]),
  );
  return {
    parts: [
      ...boxes.parts,
      ...declareBars<Dimension>(
        rows.flatMap(({ id, lock, blade, foot, head }): ShipBarRow[] => [
          { id: `oar-${id}`, radius: 0.025, from: lock, to: blade, ...wood },
          {
            id: `oar-stanchion-${id}`,
            radius,
            from: foot,
            to: head,
            color: "#beac8d",
          },
        ]),
      ),
    ],
    connections: boxes.connections,
    sites: rows.map(({ id }) => ({
      id,
      kind: "seat",
      at: {
        part: `bench-${id}`,
        align: { y: "max", z: "min" },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
      },
      width: bench.width,
      depth: bench.depth,
    })),
  };
}
