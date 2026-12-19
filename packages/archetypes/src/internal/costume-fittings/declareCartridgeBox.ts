import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStagePouch } from "../../models/weapons/AutoMovieArchetypeStagePouch";
import { CARTRIDGE_BOX_FLAP } from "../stage-mechanisms/CARTRIDGE_BOX_FLAP";
import { CARTRIDGE_BOX_PLACES } from "../stage-mechanisms/CARTRIDGE_BOX_PLACES";
import { FACING_WEARER } from "./FACING_WEARER";

/**
 * A cartridge box on its bottom, its back to the wearer at `x = 0`: the box,
 * the flap hinged along its back top edge, the loose cartridges' places on its
 * top and the loops at its back.
 */
export function declareCartridgeBox(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStagePouch.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStagePouch.Affordance,
  AutoMovieArchetypeStagePouch.Dimension
> {
  const { length, depth, thickness, width, slots, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeStagePouch.Dimension, number>
    >;
  const leather: string = "#1f1a17";
  const loops = {
    part: "box",
    align: { x: "min" },
    facing: FACING_WEARER,
  } as const;
  return {
    id,
    name: "cartridge box",
    dimensions,
    parts: [
      {
        id: "box",
        color: leather,
        shape: { type: "box", width: thickness, height: depth, depth: length },
      },
      {
        id: "lid",
        color: leather,
        shape: {
          type: "box",
          width: thickness,
          height: CARTRIDGE_BOX_FLAP.thickness,
          depth: width,
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "box", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "box", align: { y: "max" } },
        child: { part: "lid", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: "box",
          align: { x: "min", y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        travel: CARTRIDGE_BOX_FLAP.open,
        carries: ["lid"],
      },
    ],
    sites: [
      ...CARTRIDGE_BOX_PLACES.rows
        .flatMap((z) => CARTRIDGE_BOX_PLACES.columns.map((x) => ({ x, z })))
        .slice(0, slots)
        .map(
          (offset, index) =>
            ({
              id: `slot${index + 1}`,
              kind: "socket",
              at: { part: "box", align: { y: "max" }, offset },
            }) as const,
        ),
      { id: "strap", kind: "hook", at: loops },
      { id: "belt", kind: "hook", at: loops },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
