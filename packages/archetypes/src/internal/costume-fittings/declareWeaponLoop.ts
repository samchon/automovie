import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";

/**
 * Four leather walls about an upright square opening, with a strap on the
 * wearer's side: above a belt loop, along the middle of a back sleeve.
 */
export function declareWeaponLoop(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeWeaponLoop.Dimension>,
  params: AutoMovieArchetypeWeaponLoop.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWeaponLoop.Affordance,
  AutoMovieArchetypeWeaponLoop.Dimension
> {
  const aperture = { dimension: "aperture" } as const;
  const length = { dimension: "length" } as const;
  const wall = { dimension: "wall" } as const;
  const strap = { dimension: "strap" } as const;
  const strapWidth = { dimension: "strapWidth" } as const;
  const mass = { dimension: "mass" } as const;
  const belt: boolean = params.kind === "belt";
  const span = {
    operator: "+",
    left: aperture,
    right: { operator: "*", left: 2, right: wall },
  } as const;
  const half = { operator: "*", left: 0.5, right: aperture } as const;
  const opposite = { operator: "*", left: -0.5, right: aperture } as const;
  const across = { width: span, depth: wall } as const;
  const along = { width: wall, depth: aperture } as const;
  const walls = [
    { id: "wallFront", size: across, at: { z: half }, inner: { z: "min" } },
    { id: "wallBack", size: across, at: { z: opposite }, inner: { z: "max" } },
    { id: "wallLeft", size: along, at: { x: half }, inner: { x: "min" } },
    { id: "wallRight", size: along, at: { x: opposite }, inner: { x: "max" } },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "weaponLoop",
    name: belt ? "belt loop" : "back sleeve",
    draw,
    parts: [
      ...walls.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          AutoMovieArchetypeWeaponLoop.Dimension
        > => ({
          id: side.id,
          color: "#3a2a1e",
          shape: { type: "box", height: length, ...side.size },
        }),
      ),
      {
        id: "strap",
        color: "#3a2a1e",
        shape: {
          type: "box",
          width: wall,
          height: strap,
          depth: strapWidth,
        },
      },
    ],
    connections: [
      ...walls.map((side) => ({
        parent: { part: null, offset: side.at },
        child: { part: side.id, align: { y: "min", ...side.inner } as const },
      })),
      {
        parent: {
          part: "wallRight",
          align: { x: "min", y: belt ? "max" : "center" },
        },
        child: {
          part: "strap",
          align: { x: "max", y: belt ? "min" : "center" },
        },
      },
    ],
    sites: [
      {
        id: "socket",
        kind: "socket",
        at: { part: null, offset: { y: length } },
      },
      {
        id: "belt",
        kind: "hook",
        at: {
          part: "strap",
          align: { x: "min", y: belt ? "max" : "center" },
          facing: {
            out: { x: -1, y: 0, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
        },
      },
    ],
    physics: { mass, material: "leather" },
  };
}
