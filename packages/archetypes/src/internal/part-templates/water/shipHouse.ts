import type { AutoMovieArchetypeScenicShip } from "../../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import type { ShipSize } from "./ShipSize";

/** The house about a helm: a glazed front, sides open over their sills, and open aft. */
export function shipHouse(
  built: AutoMovieArchetypeScenicShip.IForm["built"],
  size: ShipSize,
): Readonly<Record<string, IPartSolid>> {
  const { freeboard, helmAt, houseWall: wall } = size;
  const material = built === "steel" ? "steel" : "oak";
  const half: PartMeasure = times(0.5, size.houseWidth);
  const aft: PartMeasure = minus(helmAt, times(0.5, size.houseLength));
  const fore: PartMeasure = plus(helmAt, times(0.5, size.houseLength));
  const front: PartMeasure = minus(fore, wall);
  const sill: PartMeasure = plus(freeboard, size.houseSill);
  const roof: PartMeasure = plus(freeboard, size.houseHeight);
  const opening: PartMeasure = minus(size.houseHeight, size.houseSill);
  const solids: Record<string, IPartSolid> = {
    houseRoof: blockSolid(
      material,
      [times(-1, half), roof, aft],
      [half, plus(roof, size.houseRoof), fore],
      BY_VOLUME,
    ),
    houseFront: blockSolid(
      material,
      [times(-1, half), freeboard, front],
      [half, sill, fore],
      BY_VOLUME,
    ),
    // Between the two fore pillars.
    houseWindow: boxSolid(
      "glass",
      [minus(size.houseWidth, times(2, wall)), opening, size.housePane],
      [0, plus(sill, times(0.5, opening)), minus(fore, times(0.5, wall))],
      BY_VOLUME,
    ),
  };
  for (const [side, sign] of [["port", 1], ["starboard", -1]] as const) {
    const x: PartMeasure = times(sign, minus(half, times(0.5, wall)));
    // It meets the front from behind.
    solids[`${side}HouseSide`] = boxSolid(
      material,
      [wall, size.houseSill, minus(size.houseLength, wall)],
      [x, plus(freeboard, times(0.5, size.houseSill)), minus(helmAt, times(0.5, wall))],
      BY_VOLUME,
    );
    const y: PartMeasure = plus(sill, times(0.5, opening));
    solids[`${side}HousePillar`] = boxSolid(material, [wall, opening, wall], [0, 0, 0], {
      ...BY_VOLUME,
      copies: {
        aft: [x, y, plus(aft, times(0.5, wall))],
        fore: [x, y, minus(fore, times(0.5, wall))],
      },
    });
  }
  return solids;
}
