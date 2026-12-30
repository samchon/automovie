import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { circleHole } from "../device-parts/circleHole";
import { circleOutline } from "../device-parts/circleOutline";
import { placeAt } from "../device-parts/placeAt";
import type { ILongGunLockSizesRod } from "../stage-mechanisms/ILongGunLockSizesRod";
import { declareOpenBarrel } from "./declareOpenBarrel";
import { placeAlongGun } from "./placeAlongGun";

/**
 * A long gun's fore-end round its barrel, on which a pump's slides. One that holds
 * a ramrod hangs lower and has a second channel for it.
 *
 * @param back Its rear end along the gun.
 * @param rod The ramrod, on a gun that has one.
 */
export function declareLongGunForeEnd(
  build: AutoMovieArchetypeLongGun.IBuild,
  color: string,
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
  const radius = scaled<Dimension>(0.5, build.foreEndDiameter);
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
          circleHole<Dimension>(sum<Dimension>(rod.radius, rod.play), {
            x: 0,
            y: difference<Dimension>(rod.drop, rod.below),
          }),
        ],
        depth: build.foreEndLength,
      },
    },
    connection: placeAt<Dimension>(id, { y: scaled<never>(-1, rod.drop), z: back }, { z: "min" }),
  };
}

type Dimension = AutoMovieArchetypeLongGun.Dimension;
