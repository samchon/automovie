import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import type { ILongGunLockSizes } from "../stage-mechanisms/ILongGunLockSizes";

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
  type: "bolt" | "block" | "solid",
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
  const w = scaled<Dimension>(0.5, build.receiverWidth);
  const h = scaled<Dimension>(0.5, build.receiverHeight);
  const left = scaled<Dimension>(-1, w);
  const bottom = scaled<Dimension>(-1, h);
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
  const outer: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, Dimension>[] =
    type === "block"
      ? [
          { x: left, y: bottom },
          { x: w, y: bottom },
          { x: w, y: h },
          { x: left, y: h },
          { x: left, y: c },
          { x: c, y: c },
          { x: c, y: scaled<Dimension>(-1, c) },
          { x: left, y: scaled<Dimension>(-1, c) },
        ]
      : [
          { x: left, y: bottom },
          { x: w, y: bottom },
          { x: w, y: h },
          { x: bolt.radius, y: h },
          { x: bolt.radius, y: scaled<never>(-1, bolt.radius) },
          { x: scaled<Dimension>(0.5, bolt.stack), y: scaled<never>(-1, bolt.radius) },
          { x: scaled<Dimension>(0.5, bolt.stack), y: scaled<never>(-1, bolt.floor) },
          { x: scaled<Dimension>(-0.5, bolt.stack), y: scaled<never>(-1, bolt.floor) },
          { x: scaled<Dimension>(-0.5, bolt.stack), y: scaled<never>(-1, bolt.radius) },
          { x: left, y: scaled<never>(-1, bolt.radius) },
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
        difference(w, c),
        scaled<Dimension>(2, c),
        difference(length, breech.port),
        color,
      ),
    ],
    connections: [
      placeAt<Dimension>(
        "receiver-side",
        { x: left, z: rear },
        { x: "min", z: "min" },
      ),
    ],
  };
}
type Dimension = AutoMovieArchetypeLongGun.Dimension;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
