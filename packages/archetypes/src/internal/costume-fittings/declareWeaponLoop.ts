import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";
import { WEAPON_LOOP_STRAP } from "./WEAPON_LOOP_STRAP";
import { WEAPON_LOOP_WALL } from "./WEAPON_LOOP_WALL";

/**
 * Four leather walls about an upright square opening, with a strap on the
 * wearer's side: above a belt loop, along the middle of a back sleeve.
 */
export function declareWeaponLoop(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeWeaponLoop.Dimension>,
  params: AutoMovieArchetypeWeaponLoop.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWeaponLoop.Affordance,
  AutoMovieArchetypeWeaponLoop.Dimension
> {
  const { aperture, length, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeWeaponLoop.Dimension, number>
  >;
  const belt: boolean = params.kind === "belt";
  const span: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { aperture: 1 } },
        { factor: 2 * WEAPON_LOOP_WALL },
      ],
    },
    { aperture },
  );
  const half: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { aperture: 1 } }] },
    { aperture },
  );
  const opposite: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -0.5, powers: { aperture: 1 } }] },
    { aperture },
  );
  const across = { width: span, depth: WEAPON_LOOP_WALL } as const;
  const along = { width: WEAPON_LOOP_WALL, depth: aperture } as const;
  const walls = [
    { id: "wallFront", size: across, at: { z: half }, inner: { z: "min" } },
    { id: "wallBack", size: across, at: { z: opposite }, inner: { z: "max" } },
    { id: "wallLeft", size: along, at: { x: half }, inner: { x: "min" } },
    { id: "wallRight", size: along, at: { x: opposite }, inner: { x: "max" } },
  ] as const;
  return {
    id: params.id,
    name: belt ? "belt loop" : "back sleeve",
    dimensions,
    parts: [
      ...walls.map(
        (wall): IAutoMovieModelElement => ({
          id: wall.id,
          color: "#3a2a1e",
          shape: { type: "box", height: length, ...wall.size },
        }),
      ),
      {
        id: "strap",
        color: "#3a2a1e",
        shape: {
          type: "box",
          width: WEAPON_LOOP_WALL,
          height: WEAPON_LOOP_STRAP[params.kind],
          depth: 0.04,
        },
      },
    ],
    connections: [
      ...walls.map((wall) => ({
        parent: { part: null, offset: wall.at },
        child: { part: wall.id, align: { y: "min", ...wall.inner } as const },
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
