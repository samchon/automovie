import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLure } from "../../models/props/equipment/AutoMovieArchetypeLure";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

/**
 * A treble hook hanging from an eye under a lure: a shank and its points about it,
 * swinging fore and aft on the joint `id`.
 *
 * @param id The joint's id, from which the parts take theirs.
 * @param at The eye.
 * @param build How many points it has, where they end and how far it swings.
 * @param color Its flat colour.
 */
export function declareTrebleHook(
  id: "frontHook" | "rearHook",
  at: Readonly<{ y: Bind; z: Bind }>,
  build: Readonly<
    Pick<AutoMovieArchetypeLure.IBuild, "points" | "point" | "swing">
  >,
  color: string,
): {
  parts: Declaration["parts"];
  repeats: NonNullable<Declaration["repeats"]>;
  joints: NonNullable<Declaration["joints"]>;
} {
  const hook = quantity<Dimension>("hook");
  const radius = scaled<Dimension>(0.5, quantity("wire"));
  const bend = { y: difference<Dimension>(at.y, hook), z: at.z };
  const steel = { color, density: MATERIAL_DENSITIES.steel } as const;
  return {
    parts: [
      {
        id,
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: at },
          to: { part: null, offset: bend },
        },
        ...steel,
      },
      {
        id: `${id}Point`,
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: {
            part: null,
            offset: {
              x: scaled(build.point.out, hook),
              y: scaled(build.point.up, hook),
            },
          },
        },
        ...steel,
      },
    ],
    repeats: [
      {
        parts: [`${id}Point`],
        at: { part: null, offset: bend },
        course: { type: "circle" },
        count: build.points,
      },
    ],
    joints: [
      {
        id,
        kind: "hinge",
        at: {
          part: null,
          offset: at,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: build.swing,
        reverse: build.swing,
        carries: [
          id,
          ...Array.from(
            { length: build.points },
            (_, index) => `${id}Point-${index}`,
          ),
        ],
        rides: null,
      },
    ],
  };
}
type Dimension = AutoMovieArchetypeLure.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Declaration = IAutoMovieModelDeclaration<
  AutoMovieArchetypeLure.Affordance,
  Dimension
>;
