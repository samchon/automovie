import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";
import { HALF } from "../model-laws/HALF";
import { WEAPON_RACK_BASE } from "./WEAPON_RACK_BASE";
import { WEAPON_RACK_POST } from "./WEAPON_RACK_POST";
import { WEAPON_RACK_SLOTS } from "./WEAPON_RACK_SLOTS";

/**
 * A base on the floor, a round post at each end and a top rail between them.
 * Six equal bays between the posts each have a slot on the base and a notch in
 * the rail's front.
 */
export function declareWeaponRack(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeWeaponRack.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWeaponRack.Affordance,
  AutoMovieArchetypeWeaponRack.Dimension
> {
  const { width, depth, height, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeWeaponRack.Dimension, number>
  >;
  // The bays share the length between the posts, half a step from each.
  const between: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { width: 1 } },
        { factor: -2 * WEAPON_RACK_POST },
      ],
    },
    { width },
  );
  const bay: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / WEAPON_RACK_SLOTS, powers: { between: 1 } }] },
    { between },
  );
  const stem: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { height: 1 } },
        { factor: -WEAPON_RACK_BASE },
      ],
    },
    { height },
  );
  const post: number = AutoMovieCoreModelCompiler.derive(HALF, {
    a: WEAPON_RACK_POST,
  });
  const posts = [
    { id: "leftPost", end: "min", inset: post },
    { id: "rightPost", end: "max", inset: -post },
  ] as const;
  return {
    id,
    name: "weapon rack",
    dimensions,
    parts: [
      {
        id: "base",
        color: "#5a3e2b",
        shape: {
          type: "box",
          width,
          height: WEAPON_RACK_BASE,
          depth,
        },
      },
      ...posts.map(
        (post): IAutoMovieModelElement => ({
          id: post.id,
          color: "#5a3e2b",
          shape: {
            type: "cylinder",
            radius: post,
            height: stem,
          },
        }),
      ),
      {
        id: "rail",
        color: "#5a3e2b",
        shape: {
          type: "box",
          width,
          height: WEAPON_RACK_POST,
          depth: WEAPON_RACK_POST,
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      ...posts.map((post) => ({
        parent: {
          part: "base",
          align: { x: post.end, y: "max" } as const,
          offset: { x: post.inset },
        },
        child: { part: post.id, align: { y: "min" } as const },
      })),
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "rail", align: { y: "max" } },
      },
    ],
    sites: ([1, 2, 3, 4, 5, 6] as const).flatMap(
      (
        slot,
      ): IAutoMovieModelSite<AutoMovieArchetypeWeaponRack.Affordance>[] => {
        const spread = {
          index: slot - 1,
          count: WEAPON_RACK_SLOTS,
          course: {
            type: "line",
            along: "x",
            align: "center",
            length: between,
            space: "around",
          },
        } as const;
        return [
          {
            id: `slot${slot}`,
            kind: "surface",
            at: { part: "base", align: { y: "max" }, spread },
            width: bay,
            depth,
          },
          {
            id: `rail${slot}`,
            kind: "surface",
            at: {
              part: "rail",
              align: { z: "max" },
              spread,
              facing: { out: { x: 0, y: 0, z: 1 } },
            },
          },
        ];
      },
    ),
    physics: { mass, material: "wood" },
  };
}
