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
 * A swivel gun: its pin standing in a socket at the origin, a Y-shaped yoke on
 * the pin, the tube between the yoke's arms and a tiller behind the breech. The
 * pin pans about the vertical and the tube tilts on the arms.
 */
export function declareSwivelGun(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeCannon.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCannon.Affordance,
  AutoMovieArchetypeCannon.Dimension
> {
  const { length, bore, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeCannon.Dimension, number>
  >;
  const { swivel, tube, vent } = CANNON_PIECES_ESTIMATES;
  const iron: string = "#3f4246";
  const outer: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { tube: 1, bore: 1 } }] },
    { tube, bore },
  );
  const half: number = combine([0.5, length]);
  const top = { part: "pin", align: { y: "max" } } as const;
  return {
    id,
    name: "swivelGun",
    dimensions,
    parts: [
      {
        id: "pin",
        color: iron,
        shape: {
          type: "cylinder",
          radius: combine([0.5, outer]),
          height: swivel.pin,
        },
      },
      ...(
        [
          { id: "yoke-left", side: 1 },
          { id: "yoke-right", side: -1 },
        ] as const
      ).map(
        (yoke): IAutoMovieModelElement => ({
          id: yoke.id,
          color: iron,
          shape: {
            type: "strut",
            radius: combine([0.25, outer]),
            from: top,
            to: {
              ...top,
              offset: {
                x: AutoMovieCoreModelCompiler.derive(
                  { terms: [{ factor: 0.5, powers: { side: 1, spread: 1 } }] },
                  { side: yoke.side, spread: swivel.spread },
                ),
                y: swivel.arm,
              },
            },
          },
        }),
      ),
      {
        id: "tube",
        color: "#8c6a3a",
        shape: {
          type: "strut",
          radius: outer,
          from: { ...top, offset: { y: swivel.arm, z: -half } },
          to: { ...top, offset: { y: swivel.arm, z: half } },
        },
      },
      {
        id: "tiller",
        color: "#6b5a3e",
        shape: {
          type: "strut",
          radius: combine([1 / 3, outer]),
          from: { part: "tube", align: { y: "min" } },
          to: {
            part: "tube",
            align: { y: "min" },
            offset: { y: -swivel.tiller },
          },
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "pin", align: { y: "min" } } },
    ],
    joints: [
      {
        id: "traverse",
        kind: "hinge",
        at: {
          ...top,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: 180,
        reverse: 180,
        carries: ["pin", "yoke-left", "yoke-right"],
        rides: null,
      },
      {
        id: "elevation",
        kind: "hinge",
        at: {
          part: "tube",
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: swivel.tilt,
        reverse: swivel.tilt,
        carries: ["tube", "tiller"],
        rides: "traverse",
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
      {
        id: "tiller",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "tiller",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: combine([2 / 3, outer]),
        length: swivel.tiller,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
