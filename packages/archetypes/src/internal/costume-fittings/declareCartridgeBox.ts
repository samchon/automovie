import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { CARTRIDGE_BOX_PLACES } from "../stage-mechanisms/CARTRIDGE_BOX_PLACES";
import { FACING_WEARER } from "./FACING_WEARER";
import { HOLSTER_SLOTS } from "./HOLSTER_SLOTS";

/**
 * A cartridge box on its bottom, its back to the wearer at `x = 0`: the box,
 * the flap hinged along its back top edge, the loose cartridges' places on its
 * top and the loops at its back.
 */
export function declareCartridgeBox(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeHolster.Dimension>,
  params: { location: IAutoMovieCompilerLocation; id?: string; slots?: number },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHolster.Affordance,
  AutoMovieArchetypeHolster.Dimension
> {
  const length = { dimension: "length" } as const;
  const depth = { dimension: "depth" } as const;
  const thickness = { dimension: "thickness" } as const;
  const width = { dimension: "width" } as const;
  const flapThickness = { dimension: "flapThickness" } as const;
  const flapOpen = { dimension: "flapOpen" } as const;
  const mass = { dimension: "mass" } as const;
  const leather: string = "#1f1a17";
  const loops = {
    part: "box",
    align: { x: "min" },
    facing: FACING_WEARER,
  } as const;
  const capacity: number = HOLSTER_SLOTS.pouch!.capacity;
  const requested: number = params.slots ?? HOLSTER_SLOTS.pouch!.slots;
  const visibleSlots: number = Math.max(
    0,
    Math.min(capacity, Math.trunc(requested)),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "holster",
    name: "cartridge box",
    draw,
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
          height: flapThickness,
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
        travel: flapOpen,
        carries: ["lid"],
      },
    ],
    sites: [
      ...CARTRIDGE_BOX_PLACES.rows
        .flatMap((z) => CARTRIDGE_BOX_PLACES.columns.map((x) => ({ x, z })))
        .slice(0, visibleSlots)
        .map(
          (offset, index) =>
            ({
              id: `slot${index + 1}` as `slot${number}`,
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
