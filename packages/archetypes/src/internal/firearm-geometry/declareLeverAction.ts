import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import type { ILongGunLockSizes } from "../stage-mechanisms/ILongGunLockSizes";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import { declareBreechBlock } from "./declareBreechBlock";

/**
 * A lever action's lever under the grip, which swings down and forward, and the
 * hammer at the breech, which follows it back to full cock as the breech block
 * does to open the port.
 */
export function declareLeverAction(
  { lever, breech: block }: ILongGunLockSizes,
  build: AutoMovieArchetypeLongGun.IBuild,
): IFirearmMechanism<AutoMovieArchetypeLongGun.Affordance, Dimension> {
  const drawn = declareBreechBlock(block, build.fittingColor, "lever");
  const color: string = build.steelColor;
  const breech = { part: "receiver", align: { z: "max" } } as const;
  const pull: Quantity = { dimension: "lengthOfPull" };
  const front: Quantity = { operator: "+", left: pull, right: lever.ahead };
  const loop: Quantity = { operator: "-", left: front, right: lever.loop };
  return {
    parts: [
      {
        id: "lever",
        color,
        shape: {
          type: "strut",
          radius: lever.radius,
          from: {
            part: null,
            offset: { y: -lever.drop, z: front },
          },
          to: {
            part: null,
            offset: { y: -lever.depth, z: loop },
          },
        },
      },
      {
        id: "hammer",
        color,
        shape: {
          type: "strut",
          radius: lever.radius,
          from: { ...breech, offset: { y: lever.rise, z: -lever.back } },
          to: {
            ...breech,
            offset: {
              y: lever.spur,
              z: lever.lean - lever.back,
            },
          },
        },
      },
      ...drawn.parts,
    ],
    connections: [],
    joints: [
      {
        id: "lever",
        kind: "hinge",
        at: {
          part: "lever",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: lever.swing,
        carries: ["lever"],
        rides: null,
      },
      {
        // @todo The hammer falls again with the closing lever. The compiler has
        // no joint that holds another; one then keeps it until the trigger moves.
        id: "hammer",
        kind: "hinge",
        at: {
          part: "hammer",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: lever.hammer,
        carries: ["hammer"],
        rides: null,
        follows: { type: "stroke", id: "lever" },
      },
      ...drawn.joints,
    ],
    sites: [],
  };
}
type Dimension = AutoMovieArchetypeLongGun.Dimension;

type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
