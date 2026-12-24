import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";
import { touching } from "../contact-surfaces/touching";
import { WEAPON_LOOP_COLOR } from "./WEAPON_LOOP_COLOR";
import { WEAPON_LOOP_FORMS } from "./WEAPON_LOOP_FORMS";

/**
 * A round ring or four walls about an upright opening, with a strap on the
 * wearer's side: from the opening's foot to above it, or along its middle.
 */
export function declareWeaponLoop(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeWeaponLoop.Dimension>,
  params: AutoMovieArchetypeWeaponLoop.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWeaponLoop.Affordance,
  AutoMovieArchetypeWeaponLoop.Dimension
> {
  const color = params.color ?? WEAPON_LOOP_COLOR;
  const aperture = { dimension: "aperture" } as const;
  const length = { dimension: "length" } as const;
  const wall = { dimension: "wall" } as const;
  const strap = { dimension: "strap" } as const;
  const strapWidth = { dimension: "strapWidth" } as const;
  const mass = { dimension: "mass" } as const;
  const form = WEAPON_LOOP_FORMS[params.kind];
  const above: boolean = (params.strapAt ?? form.strapAt) === "above";
  const round: boolean = (params.section ?? form.section) === "round";
  const beside = round ? "ring" : "wallRight";
  const span = {
    operator: "+",
    left: aperture,
    right: { operator: "*", left: 2, right: wall },
  } as const;
  const half = { operator: "*", left: 0.5, right: aperture } as const;
  const opposite = { operator: "*", left: -0.5, right: aperture } as const;
  const across = { width: span, depth: wall } as const;
  const along = { width: wall, depth: aperture } as const;
  const walls = ([
    { id: "wallFront", size: across, at: { z: half }, inner: { z: "min" } },
    { id: "wallBack", size: across, at: { z: opposite }, inner: { z: "max" } },
    { id: "wallLeft", size: along, at: { x: half }, inner: { x: "min" } },
    { id: "wallRight", size: along, at: { x: opposite }, inner: { x: "max" } },
  ] as const).filter(() => !round);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "weaponLoop",
    name: form.name,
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
          color,
          shape: { type: "box", height: length, ...side.size },
        }),
      ),
      ...(round
        ? [
            {
              id: "ring",
              color,
              shape: {
                type: "tube" as const,
                // An odd number turns the middle of a face to the strap.
                segments: 17,
                radii: "face" as const,
                stations: [0, length].map((y) => ({
                  y,
                  outer: { operator: "+" as const, left: half, right: wall },
                  inner: half,
                })),
              },
            },
          ]
        : []),
      ...[
        { id: "strap", height: strap },
        ...(above ? [{ id: "strapFoot", height: length }] : []),
      ].map(({ id, height }) => ({
        id,
        color,
        shape: {
          type: "box" as const,
          width: wall,
          height,
          depth: strapWidth,
        },
      })),
    ],
    connections: [
      ...walls.map((side) => ({
        parent: { part: null, offset: side.at },
        child: { part: side.id, align: { y: "min", ...side.inner } as const },
      })),
      {
        parent: {
          part: beside,
          align: { x: "min", y: above ? "max" : "center" },
        },
        child: {
          part: "strap",
          align: { x: "max", y: above ? "min" : "center" },
        },
      },
      ...(above
        ? [
            {
              parent: {
                part: beside,
                align: { x: "min" as const, y: "min" as const },
              },
              child: {
                part: "strapFoot",
                align: { x: "max" as const, y: "min" as const },
              },
            },
          ]
        : []),
    ],
    sites: touching([
      {
        id: "mount",
        at: { part: null, offset: { y: length } },
      },
      {
        id: "belt",
        at: {
          part: "strap",
          align: { x: "min", y: above ? "max" : "center" },
          facing: {
            out: { x: -1, y: 0, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
        },
      },
    ]),
    physics: { mass, material: "leather" },
  };
}
