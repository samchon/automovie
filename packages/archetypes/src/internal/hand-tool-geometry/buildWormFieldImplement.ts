import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeLongTool } from "../../props/tool/AutoMovieArchetypeLongTool";
import { FIELD_IMPLEMENTS_WORM } from "./FIELD_IMPLEMENTS_WORM";
import { faceFieldImplement } from "./faceFieldImplement";
import { shaftFieldImplement } from "./shaftFieldImplement";

/**
 * Builds a 6-pdr field gun's worm on the long tool's builder, standing along
 * `+Y` from its coil at the origin.
 *
 * The iron and the staff carry their read weights, the iron's shared between
 * its coil and its socket by their drawn volumes.
 *
 * @param builder The long tool's builder.
 * @param length The implement's drawn length, metres.
 * @param radius The staff's radius, metres.
 * @param mass The implement's drawn mass, kilograms.
 */
export function buildWormFieldImplement(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeLongTool.Affordance,
    AutoMovieArchetypeLongTool.Dimension
  >,
  length: number,
  radius: number,
  mass: number,
): void {
  const iron: string = "#4a4d52";
  const coil: number = FIELD_IMPLEMENTS_WORM.iron -
    FIELD_IMPLEMENTS_WORM.socket;
  const circle: number = FIELD_IMPLEMENTS_WORM.circle / 2;
  const socket: number = FIELD_IMPLEMENTS_WORM.socketDiameter / 2;
  // The iron's read weight shared by the coil's and the socket's drawn volumes.
  const coilVolume: number = Math.PI * circle * circle * coil;
  const socketVolume: number = Math.PI *
    socket *
    socket *
    FIELD_IMPLEMENTS_WORM.socket;
  const ironShare: number =
    FIELD_IMPLEMENTS_WORM.wormMass / mass / (coilVolume + socketVolume);
  builder.rod(
    "coil",
    circle,
    AutoMovieCoreVector3.create(0, 0, 0),
    AutoMovieCoreVector3.create(0, coil, 0),
    {
      color: iron,
      share: ironShare * coilVolume,
    },
  );
  builder.rod(
    "socket",
    socket,
    AutoMovieCoreVector3.create(0, coil, 0),
    AutoMovieCoreVector3.create(0, FIELD_IMPLEMENTS_WORM.iron, 0),
    {
      color: iron,
      share: ironShare * socketVolume,
    },
  );
  builder.rod(
    "staff",
    radius,
    AutoMovieCoreVector3.create(0, FIELD_IMPLEMENTS_WORM.iron, 0),
    AutoMovieCoreVector3.create(0, length, 0),
    {
      color: "#c8a874",
      share: 1 - FIELD_IMPLEMENTS_WORM.wormMass / mass,
    },
  );
  faceFieldImplement(builder, "along");
  shaftFieldImplement(builder, FIELD_IMPLEMENTS_WORM.iron, length, radius);
}
