import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../weapons/AutoMovieArchetypeCannon";
import { CANNON_PIECES_ESTIMATES } from "../stage-mechanisms/CANNON_PIECES_ESTIMATES";
import { scaleDrawnSize } from "./scaleDrawnSize";

/**
 * A naval gun on its carriage, whose four trucks stand on the deck, each at its
 * own height. The tube turns on its trunnions, a little behind its middle.
 */
export function declareNavalGun(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeCannon.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCannon.Affordance,
  AutoMovieArchetypeCannon.Dimension
> {
  const { length, bore, frontWheelDiameter, wheelDiameter, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeCannon.Dimension, number>
    >;
  const { carriage, tube, trunnion, vent, elevation, depression } =
    CANNON_PIECES_ESTIMATES;
  const wood: string = "#6b5a3e";
  const outer: number = scaleDrawnSize(bore, tube / 2);
  const fore: number = scaleDrawnSize(frontWheelDiameter, 0.5);
  const hind: number = scaleDrawnSize(wheelDiameter, 0.5);
  // The carriage clears its taller trucks.
  const bed: number = AutoMovieCoreModelCompiler.fits(fore, { minimum: hind }) ? fore : hind;
  const hub: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: carriage.width / 2 },
        { factor: 0.5, powers: { outer: 1 } },
      ],
    },
    { outer },
  );
  const muzzle: number = scaleDrawnSize(length, 0.5);
  const oppositeHub: number = scaleDrawnSize(hub, -1);
  const trucks = [
    { id: "truck-fore-left", side: 1, end: 1, radius: fore },
    { id: "truck-hind-left", side: 1, end: -1, radius: hind },
    { id: "truck-fore-right", side: -1, end: 1, radius: fore },
    { id: "truck-hind-right", side: -1, end: -1, radius: hind },
  ] as const;
  return {
    id,
    name: "navalGun",
    dimensions,
    parts: [
      {
        id: "carriage",
        color: wood,
        shape: {
          type: "box",
          width: carriage.width,
          height: carriage.height,
          depth: carriage.length,
        },
      },
      ...trucks.map((truck): IAutoMovieModelElement => {
        const y: number = truck.radius;
        const z: number = (truck.end * carriage.length * carriage.trucks) / 2;
        const x: number = carriage.width / 2;
        return {
          id: truck.id,
          color: wood,
          shape: {
            type: "strut",
            radius: truck.radius,
            from: { part: null, offset: { x: truck.side * x, y, z } },
            to: { part: null, offset: { x: truck.side === 1 ? hub : oppositeHub, y, z } },
          },
        };
      }),
      {
        id: "tube",
        color: "#3f4246",
        shape: {
          type: "strut",
          radius: outer,
          from: {
            part: "carriage",
            align: { y: "max" },
            offset: { z: scaleDrawnSize(muzzle, -1) },
          },
          to: {
            part: "carriage",
            align: { y: "max" },
            offset: { z: muzzle },
          },
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: bed } },
        child: { part: "carriage", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "elevation",
        kind: "hinge",
        at: {
          part: "tube",
          axes: "model",
          offset: { z: scaleDrawnSize(length, -trunnion) },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: elevation,
        reverse: depression,
        carries: ["tube"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "muzzle",
        kind: "socket",
        direction: "along",
        at: {
          part: "tube",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "vent",
        kind: "socket",
        direction: "along",
        at: {
          part: "tube",
          align: { y: "min" },
          axes: "model",
          offset: { y: outer, z: scaleDrawnSize(length, vent) },
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
