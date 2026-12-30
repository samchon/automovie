import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { CANNON_PIECES_SIZES } from "../stage-mechanisms/CANNON_PIECES_SIZES";
import { declareBoredTube } from "./declareBoredTube";

type Dimension = AutoMovieArchetypeCannon.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const dim = quantity<Dimension>;

/**
 * A swivel gun: its pin standing in a socket at the origin, a Y-shaped yoke on
 * the pin, the tube on its trunnions between the yoke's arms and a tiller behind
 * the breech. The pin pans about the vertical without a stop and the tube tilts on
 * the arms.
 */
export function declareSwivelGun(
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
  colors: Readonly<Record<AutoMovieArchetypeCannon.Colored, string>>,
  own?: AutoMovieArchetypeCannon.IOwnBuild<"swivelGun">,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCannon.Affordance, Dimension> {
  const build = { ...CANNON_PIECES_SIZES, ...own };
  const { tube, muzzle, bottom, vent } = build;
  const swivel = { ...CANNON_PIECES_SIZES.swivel, ...own?.swivel };
  const radii = { ...CANNON_PIECES_SIZES.radii, ...own?.radii };
  const { iron } = colors;
  const length: Quantity = dim("length");
  const times = scaled<Dimension>;
  const outer = times(times(0.5, tube), dim("bore"));
  // The trunnion begins halfway between the bore and the muzzle's outer wall.
  const seat = times(0.5, sum(times(0.5, dim("bore")), times(muzzle, outer)));
  const top = { part: "pin", align: { y: "max" } } as const;
  const trunnions = [
    { id: "trunnion-left", side: 1 },
    { id: "trunnion-right", side: -1 },
  ] as const;
  // On the axis on which the tube tilts, so far from its middle.
  const across = (x: Quantity) => ({
    part: "tube",
    align: { y: "center" },
    axes: "model",
    offset: { x },
  }) as const;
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
          radius: scaled(radii.pin, outer),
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
            radius: scaled(radii.arm, outer),
            from: top,
            to: {
              ...top,
              offset: {
                x: times(yoke.side, times(0.5, swivel.spread)),
                y: swivel.arm,
              },
            },
          },
        }),
      ),
      ...trunnions.map(
        ({ id: trunnion, side }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          // From inside the tube's wall, at its thinnest, to the arm's end.
          id: trunnion,
          color: colors.tube,
          shape: {
            type: "strut",
            radius: scaled(radii.arm, outer),
            from: across(times(side, seat)),
            to: across(times(side, times(0.5, swivel.spread))),
          },
        }),
      ),
      declareBoredTube(
        "tube",
        colors.tube,
        outer,
        dim("bore"),
        scaled(bottom, dim("bore")),
        length,
        scaled(muzzle, outer),
      ),
      {
        id: "tiller",
        color: colors.wood,
        shape: {
          type: "strut",
          radius: scaled(radii.tiller, outer),
          from: { part: "tube", align: { y: "min" } },
          to: {
            part: "tube",
            align: { y: "min" },
            offset: { y: times(-1, swivel.tiller) },
          },
        },
      },
    ],
    fits: [
      {
        parts: ["pin", "yoke-left", "yoke-right"],
        depth: larger(scaled(radii.pin, outer), scaled(radii.arm, outer)),
      },
      {
        parts: ["tube", "trunnion-left", "trunnion-right"],
        depth: larger(
          difference(outer, seat),
          scaled(radii.arm, outer),
        ),
      },
      {
        parts: ["yoke-left", "trunnion-left"],
        depth: scaled(radii.arm, outer),
      },
      {
        parts: ["yoke-right", "trunnion-right"],
        depth: scaled(radii.arm, outer),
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
        endless: true,
        at: {
          ...top,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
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
        carries: ["tube", "tiller", "trunnion-left", "trunnion-right"],
        rides: "traverse",
      },
    ],
    sites: touching([
      {
        id: "mouth",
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
        symmetry: "round",
        at: {
          part: "tiller",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: times(2, times(radii.tiller, outer)),
        length: swivel.tiller,
      },
    ]),
    physics: { mass: dim("mass"), material: "composite", acoustic: "metal" },
  };
}
