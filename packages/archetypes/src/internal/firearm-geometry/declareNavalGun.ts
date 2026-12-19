import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { combine } from "../model-laws/combine";
import { CANNON_PIECES_ESTIMATES } from "../stage-mechanisms/CANNON_PIECES_ESTIMATES";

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
  const outer: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { tube: 1, bore: 1 } }] },
    { tube, bore },
  );
  const fore: number = combine([0.5, frontWheelDiameter]);
  const hind: number = combine([0.5, wheelDiameter]);
  // The carriage clears its taller trucks: the lower of the two depths below
  // it, turned back to a height.
  const bed: number = combine([
    -1,
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: -1, powers: { fore: 1 } }], most: -hind },
      { fore },
    ),
  ]);
  const muzzle: number = combine([0.5, length]);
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
        // Each truck stands on the carriage's bottom face, on its side and along
        // the carriage's fore-and-aft truck spacing.
        const share: number = AutoMovieCoreModelCompiler.derive(
          {
            terms: [
              { factor: 0.5 },
              { factor: 0.5, powers: { end: 1, trucks: 1 } },
            ],
          },
          { end: truck.end, trucks: carriage.trucks },
        );
        const drop: number = combine([1, truck.radius], [-1, bed]);
        const from = {
          part: "carriage" as const,
          align: {
            x: truck.side === 1 ? ("max" as const) : ("min" as const),
            y: "min" as const,
            z: { share },
          },
          axes: "model" as const,
          offset: { y: drop },
        };
        return {
          id: truck.id,
          color: wood,
          shape: {
            type: "strut",
            radius: truck.radius,
            from,
            to: {
              ...from,
              offset: {
                x: AutoMovieCoreModelCompiler.derive(
                  { terms: [{ factor: 0.5, powers: { side: 1, outer: 1 } }] },
                  { side: truck.side, outer },
                ),
                y: drop,
              },
            },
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
            offset: { z: -muzzle },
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
          offset: { z: combine([-trunnion, length]) },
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
          offset: { y: outer, z: combine([vent, length]) },
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
