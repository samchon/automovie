import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { facing } from "../mechanism/facing";
import { plus } from "../mechanism/plus";
import { rollingWheel } from "../mechanism/rollingWheel";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { CART_SIZE } from "./CART_SIZE";
import type { CartPaint } from "./CartPaint";
import type { ICartWheelStock } from "./ICartWheelStock";

/**
 * An axle that ends at the outer faces of its hubs, and its two spoked wheels, each of which spins
 * by itself.
 *
 * Iron weighs what its volume does, and wood takes its share of the carrier's mass.
 *
 * @param pair The distance between the wheels, centre to centre, their radius, how far ahead of
 *   the hind axle they stand, how many spokes each has, the names of both spins, what they are
 *   made of, and the member that carries them. Absent, `body`.
 */
export function cartWheels(
  pair: Readonly<{
    track: PartMeasure;
    radius: PartMeasure;
    z: PartMeasure;
    spokes: number;
    spins: readonly [left: string, right: string];
    stock: ICartWheelStock;
    on?: string;
  }>,
  paint: CartPaint,
): Readonly<{ axle: IPartSolid; members: Readonly<Record<string, IPartMember>> }> {
  const { track, radius, z, spokes, spins, stock, on } = pair;
  const { hubLength, hubDiameter, axleDiameter } = CART_SIZE;
  const wood = { ...BY_VOLUME };
  const across: PartMeasure = plus(track, hubLength);
  const wheel = (name: string, side: 1 | -1) =>
    rollingWheel(
      name,
      {
        centre: [times(times(0.5, side), track), radius, z],
        radius,
        build: {
          width: CART_SIZE.wheelWidth,
          tyre: CART_SIZE.tyreDepth,
          rim: CART_SIZE.rimDepth,
          hub: times(0.5, hubDiameter),
          hubLength,
          axle: times(0.5, axleDiameter),
          spoke: times(0.5, CART_SIZE.spokeDiameter),
          spokes,
        },
        materials: { tyre: stock.tyre, rim: "ash", spoke: "ash" },
        weights: {
          ...(METALS.has(stock.tyre) ? {} : { tyre: wood.weight }),
          rim: wood.weight,
          spoke: wood.weight,
        },
        colors: {
          ...(METALS.has(stock.tyre) ? { tyre: paint.metal } : {}),
          rim: paint.wood,
          spoke: paint.paint,
        },
      },
      on,
    );
  return {
    axle: tubeSolid(
      stock.axle,
      [times(0.5, axleDiameter), 0],
      across,
      [times(-0.5, across), radius, z],
      {
        ...(METALS.has(stock.axle) ? { color: paint.metal } : { ...wood, color: paint.wood }),
        turn: facing("+x"),
      },
    ),
    members: { ...wheel(spins[0], 1), ...wheel(spins[1], -1) },
  };
}

const METALS: ReadonlySet<IPartSolid["material"]> = new Set(["steel", "wroughtIron", "castIron"]);
