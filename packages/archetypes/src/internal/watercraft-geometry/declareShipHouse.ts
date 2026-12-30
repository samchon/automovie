import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { ShipFittings } from "./ShipFittings";

/** A house about the helm: a glazed front, open sides over their sills and open aft. */
export function declareShipHouse(
  colors: Readonly<Record<AutoMovieArchetypeScenicShip.Colored, string>>,
): ShipFittings {
  const own = (dimension: Dimension): Expr => quantity<Dimension>(dimension);
  const deck: Expr = own("freeboard");
  const width: Expr = own("houseWidth");
  const length: Expr = own("houseLength");
  const wall: Expr = own("houseWall");
  const sill: Expr = own("houseSill");
  const opening: Expr = difference<Dimension>(own("houseHeight"), sill);
  const between: Expr = difference<Dimension>(
    width,
    scaled<Dimension>(2, wall),
  );
  const paint = { color: colors.house };
  const sides = [
    ["starboard", -1, "min"],
    ["port", 1, "max"],
  ] as const;
  return declareBoxes<Dimension>([
    {
      id: "wheelhouse-roof",
      size: [width, own("houseRoof"), length],
      on: {
        part: null,
        offset: { y: sum<Dimension>(deck, own("houseHeight")), z: own("helmAt") },
      },
      by: { y: "min" },
      ...paint,
    },
    {
      id: "wheelhouse-front",
      size: [width, sill, wall],
      on: {
        part: null,
        offset: { y: deck, z: sum<Dimension>(own("helmAt"), scaled<Dimension>(0.5, length)) },
      },
      by: { y: "min", z: "max" },
      ...paint,
    },
    {
      // Between the two fore pillars.
      id: "wheelhouse-window",
      size: [between, opening, own("housePane")],
      on: { part: "wheelhouse-front", align: { y: "max" } },
      by: { y: "min" },
      color: colors.window,
      surface: "glass",
    },
    ...sides.flatMap(([side, sign, edge]): Row[] => [
      {
        // It meets the front from behind.
        id: `wheelhouse-side-${side}`,
        size: [wall, sill, difference<Dimension>(length, wall)],
        on: {
          part: null,
          offset: {
            x: scaled<Dimension>(scaled<never>(0.5, sign), width),
            y: deck,
            z: difference<Dimension>(own("helmAt"), scaled<Dimension>(0.5, length)),
          },
        },
        by: { x: edge, y: "min", z: "min" },
        ...paint,
      },
      {
        id: `wheelhouse-pillar-${side}-aft`,
        size: [wall, opening, wall],
        on: { part: `wheelhouse-side-${side}`, align: { y: "max", z: "min" } },
        by: { y: "min", z: "min" },
        ...paint,
      },
      {
        id: `wheelhouse-pillar-${side}-fore`,
        size: [wall, opening, wall],
        on: { part: "wheelhouse-front", align: { x: edge, y: "max" } },
        by: { x: edge, y: "min" },
        ...paint,
      },
    ]),
  ]);
}
type Dimension = AutoMovieArchetypeScenicShip.Dimension;
type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Row = IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension>;
