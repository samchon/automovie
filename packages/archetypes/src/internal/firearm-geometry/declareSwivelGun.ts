import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { SWIVEL_GUN_BUILD } from "../stage-mechanisms/SWIVEL_GUN_BUILD";
import { declareBoredTube } from "./declareBoredTube";

type Dimension = AutoMovieArchetypeCannon.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const dim = quantity<Dimension>;

/**
 * A swivel gun: its pin standing in a socket at the origin, a Y-shaped yoke on
 * the pin, the tube between the yoke's arms and a tiller behind the breech. The
 * pin pans about the vertical and the tube tilts on the arms.
 */
export function declareSwivelGun(
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
  own?: Partial<AutoMovieArchetypeCannon.ISwivelGunBuild>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCannon.Affordance, Dimension> {
  const build = { ...SWIVEL_GUN_BUILD, ...own };
  const { swivel, tube, bottom, vent, ironColor: iron } = build;
  const length: Quantity = dim("length");
  const outer: Quantity = scaled(0.5 * tube, dim("bore"));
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
          radius: scaled(0.5, outer),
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
            radius: scaled(0.25, outer),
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
      declareBoredTube(
        "tube",
        build.tubeColor,
        outer,
        dim("bore"),
        scaled(bottom, dim("bore")),
        length,
      ),
      {
        id: "tiller",
        color: build.woodColor,
        shape: {
          type: "strut",
          radius: scaled(1 / 3, outer),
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
      {
        parent: {
          ...top,
          offset: { y: swivel.arm },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        child: { part: "tube", align: { y: "center" } },
      },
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
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: swivel.tilt,
        reverse: swivel.tilt,
        carries: ["tube", "tiller"],
        rides: "traverse",
      },
    ],
    sites: touching([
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
        depth: difference(length, scaled(bottom, dim("bore"))),
      },
      {
        id: "vent",
        kind: "socket",
        direction: "along",
        at: {
          part: "tube",
          align: { y: "min" },
          axes: "model",
          offset: { y: outer, z: scaled(vent, length) },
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
        aperture: scaled(2 / 3, outer),
        length: swivel.tiller,
      },
    ]),
    physics: { mass: dim("mass"), material: "composite", acoustic: "metal" },
  };
}
