import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { CANNON_PIECES_ESTIMATES } from "../stage-mechanisms/CANNON_PIECES_ESTIMATES";

type Dimension = AutoMovieArchetypeCannon.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const dim = (
  dimension: Dimension,
): IAutoMovieModelDeclaration.IQuantity<Dimension> => ({ dimension });

const scaled = (
  value: Quantity,
  factor: number,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
  operator: "*",
  left: value,
  right: factor,
});

/**
 * A swivel gun: its pin standing in a socket at the origin, a Y-shaped yoke on
 * the pin, the tube between the yoke's arms and a tiller behind the breech. The
 * pin pans about the vertical and the tube tilts on the arms.
 */
export function declareSwivelGun(
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCannon.Affordance, Dimension> {
  const { swivel, tube, vent } = CANNON_PIECES_ESTIMATES;
  const iron: string = "#3f4246";
  const length: Quantity = dim("length");
  const outer: Quantity = scaled(dim("bore"), 0.5 * tube);
  const half: Quantity = scaled(length, 0.5);
  const top = { part: "pin", align: { y: "max" } } as const;
  return {
    type: "model",
    location,
    id: id ?? "swivelGun",
    name: "swivelGun",
    draw,
    parts: [
      {
        id: "pin",
        color: iron,
        shape: {
          type: "cylinder",
          radius: scaled(outer, 0.5),
          height: swivel.pin,
        },
      },
      ...(
        [
          { id: "yoke-left", side: 1 },
          { id: "yoke-right", side: -1 },
        ] as const
      ).map(
        (
          yoke,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: yoke.id,
          color: iron,
          shape: {
            type: "strut",
            radius: scaled(outer, 0.25),
            from: top,
            to: {
              ...top,
              offset: {
                x: 0.5 * yoke.side * swivel.spread,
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
          from: { ...top, offset: { y: swivel.arm, z: scaled(half, -1) } },
          to: { ...top, offset: { y: swivel.arm, z: half } },
        },
      },
      {
        id: "tiller",
        color: "#6b5a3e",
        shape: {
          type: "strut",
          radius: scaled(outer, 1 / 3),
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
          offset: { y: outer, z: scaled(length, vent) },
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
        aperture: scaled(outer, 2 / 3),
        length: swivel.tiller,
      },
    ],
    physics: { mass: dim("mass"), material: "composite", acoustic: "metal" },
  };
}
