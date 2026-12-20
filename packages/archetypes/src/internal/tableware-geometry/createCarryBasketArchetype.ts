import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeCarryBasket } from "../../models/props/container/AutoMovieArchetypeCarryBasket";
import type { AutoMovieArchetypeTray } from "../../models/props/household/AutoMovieArchetypeTray";
import { declareTrayWell } from "./declareTrayWell";
import { drawTray } from "./drawTray";

const WICKER: string = "#b08d57";

/** The middle of a wall's top edge. */
const FRONT: IAutoMovieModelAnchor = {
  part: "wallFront",
  align: { y: "max" },
};
const BACK: IAutoMovieModelAnchor = { part: "wallBack", align: { y: "max" } };

/** A deep basket under a carrying bar on two posts. */
export function createCarryBasketArchetype(
  params: Omit<AutoMovieArchetypeTray.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCarryBasket.Affordance,
  AutoMovieArchetypeCarryBasket.Dimension
> {
  const well = declareTrayWell<AutoMovieArchetypeCarryBasket.Dimension>(WICKER);
  const depth = { dimension: "depth" } as const;
  const wall = { dimension: "wall" } as const;
  const grip = { dimension: "grip" } as const;
  const clearance = { dimension: "clearance" } as const;
  const mass = { dimension: "mass" } as const;
  const gripRadius = { operator: "*", left: 0.5, right: grip } as const;
  const rise = { y: clearance } as const;
  const clearBar = {
    operator: "-",
    left: depth,
    right: { operator: "+", left: wall, right: grip },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "tray",
    name: "basket",
    draw: drawTray("basket", params, seed),
    parts: [
      ...well.parts,
      {
        id: "frontPost",
        shape: {
          type: "strut",
          radius: gripRadius,
          from: FRONT,
          to: { ...FRONT, offset: rise },
        },
        color: WICKER,
      },
      {
        id: "backPost",
        shape: {
          type: "strut",
          radius: gripRadius,
          from: BACK,
          to: { ...BACK, offset: rise },
        },
        color: WICKER,
      },
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: gripRadius,
          from: { ...BACK, offset: rise },
          to: { ...FRONT, offset: rise },
        },
        color: WICKER,
      },
    ],
    connections: well.connections,
    sites: [
      well.inside,
      {
        id: "handle",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: grip,
        length: clearBar,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
