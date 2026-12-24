import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { circleOutline } from "../device-parts/circleOutline";
import { placeAt } from "../device-parts/placeAt";
import type { ILongGunLockSizesRod } from "../stage-mechanisms/ILongGunLockSizesRod";
import { declareOpenBarrel } from "./declareOpenBarrel";
import { placeAlongGun } from "./placeAlongGun";

type Dimension = AutoMovieArchetypeLongGun.Dimension;

/** The sixteen sides of a round hole pass its circle when its corners stand off this share. */
const CORNER: number = 1.02;

/**
 * A long gun's fore-end round its barrel, on which a pump's slides. A musket's
 * hangs lower and has a second channel for the ramrod.
 *
 * @param back Its rear end along the gun.
 * @param rod The musket's ramrod.
 */
export function declareLongGunForeEnd(
  build: AutoMovieArchetypeLongGun.IBuild,
  back: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  rod?: ILongGunLockSizesRod,
): {
  part: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
  connection: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >;
} {
  const id: string = "fore-end";
  const color: string = build.foreEndColor;
  const radius: number = 0.5 * build.foreEndDiameter;
  if (rod === undefined)
    return {
      part: {
        ...declareOpenBarrel<Dimension>(
          id,
          color,
          radius,
          build.barrelRadius,
          build.foreEndLength,
        ),
        density: build.foreEndDensity,
      },
      connection: placeAlongGun<Dimension>(id, 0, back),
    };
  return {
    part: {
      id,
      color,
      density: build.foreEndDensity,
      shape: {
        type: "extrusion",
        outer: circleOutline<Dimension>(radius),
        holes: [
          circleOutline<Dimension>(build.barrelRadius, { x: 0, y: rod.drop }),
          circleOutline<Dimension>(CORNER * (rod.radius + rod.play), {
            x: 0,
            y: rod.drop - rod.below,
          }),
        ],
        depth: build.foreEndLength,
      },
    },
    connection: placeAt<Dimension>(
      id,
      { y: -rod.drop, z: back },
      { z: "min" },
    ),
  };
}
