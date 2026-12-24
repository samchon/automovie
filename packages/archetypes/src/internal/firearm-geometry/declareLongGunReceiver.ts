import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { difference } from "../authored-measures/difference";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import type { ILongGunLockSizes } from "../stage-mechanisms/ILongGunLockSizes";
import type { ILongGunJoinery } from "./ILongGunJoinery";

/**
 * A long gun's receiver, its outline about the barrel's line.
 *
 * One with a breech block has a channel for the block, whose right wall leaves a
 * port behind the barrel. A bolt action's is open above and on the right of the
 * bolt, where the handle lifts and slides, with the magazine's well below the
 * bolt. A muzzle-loader's is solid.
 *
 * @param rear The receiver's rear end along the gun.
 * @param length Its length up to the barrel.
 */
export function declareLongGunReceiver(
  type: ILongGunJoinery["receiver"],
  build: AutoMovieArchetypeLongGun.IBuild,
  lock: ILongGunLockSizes,
  rear: Bind,
  length: Bind,
  color: string,
): {
  parts: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    Dimension
  >[];
  connections: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >[];
} {
  const w: number = 0.5 * build.receiverWidth;
  const h: number = 0.5 * build.receiverHeight;
  if (type === "solid")
    return {
      parts: [
        boxPart<Dimension>(
          "receiver",
          build.receiverWidth,
          build.receiverHeight,
          length,
          color,
        ),
      ],
      connections: [],
    };
  const { bolt, breech } = lock;
  const c: number = breech.radius;
  const outer: readonly IAutoMovieModelOutlinePoint[] =
    type === "block"
      ? [
          { x: -w, y: -h },
          { x: w, y: -h },
          { x: w, y: h },
          { x: -w, y: h },
          { x: -w, y: c },
          { x: c, y: c },
          { x: c, y: -c },
          { x: -w, y: -c },
        ]
      : [
          { x: -w, y: -h },
          { x: w, y: -h },
          { x: w, y: h },
          { x: bolt.radius, y: h },
          { x: bolt.radius, y: -bolt.radius },
          { x: 0.5 * bolt.stack, y: -bolt.radius },
          { x: 0.5 * bolt.stack, y: -bolt.floor },
          { x: -0.5 * bolt.stack, y: -bolt.floor },
          { x: -0.5 * bolt.stack, y: -bolt.radius },
          { x: -w, y: -bolt.radius },
        ];
  const receiver: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    Dimension
  > = {
    id: "receiver",
    color,
    shape: { type: "extrusion", outer, depth: length },
  };
  if (type === "bolt") return { parts: [receiver], connections: [] };
  return {
    parts: [
      receiver,
      boxPart<Dimension>(
        "receiver-side",
        w - c,
        2 * c,
        difference(length, breech.port),
        color,
      ),
    ],
    connections: [
      placeAt<Dimension>(
        "receiver-side",
        { x: -w, z: rear },
        { x: "min", z: "min" },
      ),
    ],
  };
}
type Dimension = AutoMovieArchetypeLongGun.Dimension;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
