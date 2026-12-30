import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { PROJECTILE_COLORS } from "./PROJECTILE_COLORS";

/**
 * A shaft upright on its nock, with a four-sided steel head where it has one and
 * the feathers whose sizes the author gives.
 */
export function declareProjectileShaft(
  { name, headed, vanes: feathers }: Readonly<AutoMovieArchetypeProjectile.IShaft>,
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeProjectile.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProjectile.Affordance,
  AutoMovieArchetypeProjectile.Dimension
> {
  const colors = { ...PROJECTILE_COLORS, ...params.colors };
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const head = quantity<Dimension>("head");
  const headWidth = quantity<Dimension>("headWidth");
  const pinch = quantity<Dimension>("pinch");
  const wood = headed ? difference(length, head) : length;
  const radius = scaled(0.5, diameter);
  const material = params.material ?? "wood";
  const { fletching } = params;
  const count: number = fletching?.count ?? feathers;
  const fletched: boolean = fletching !== undefined;
  const pinched = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "projectile",
    name,
    draw,
    // The nocking fingers take the shaft behind its head.
    relations: [{ type: "inside", things: [{ site: "nockGrip" }], of: "shaft" }],
    parts: [
      {
        id: "shaft",
        // Another material brings its own look where the author states no color.
        color:
          params.material === undefined ? colors.shaft : params.colors?.shaft,
        surface: material,
        density: MATERIAL_DENSITIES.ash,
        shape: { type: "cylinder", radius, height: wood },
      },
      ...(headed
        ? ([
            {
              id: "head",
              color: colors.head,
              surface: "steel",
              ...(params.headMass === undefined
                ? { density: MATERIAL_DENSITIES.steel }
                : { mass: quantity<Dimension>("headMass") }),
              shape: {
                type: "convex",
                points: [
                  { x: scaled(0.5, headWidth), y: 0, z: 0 },
                  { x: 0, y: 0, z: scaled(0.5, headWidth) },
                  { x: scaled(-0.5, headWidth), y: 0, z: 0 },
                  { x: 0, y: 0, z: scaled(-0.5, headWidth) },
                  { x: 0, y: head, z: 0 },
                ],
              },
            },
          ] as const)
        : []),
      ...(fletched
        ? ([
            {
              id: "vane",
              color: colors.vanes,
              mass: quotient<Dimension>(quantity<Dimension>("featherMass"), count),
              shape: {
                type: "box",
                width: quantity<Dimension>("featherThickness"),
                height: quantity<Dimension>("featherLength"),
                depth: quantity<Dimension>("featherHeight"),
              },
            },
          ] as const)
        : []),
    ],
    ...(fletched
      ? {
          repeats: [
            {
              parts: ["vane"],
              at: {
                part: "shaft",
                align: { y: "min" as const },
                offset: { y: quantity<Dimension>("featherPlace") },
              },
              course: { type: "circle" as const },
              count,
            },
          ],
        }
      : {}),
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
      ...(headed
        ? ([
            {
              parent: { part: "shaft", align: { y: "max" } },
              child: { part: "head", align: { y: "min" } },
            },
          ] as const)
        : []),
      ...(fletched
        ? ([
            {
              parent: { part: null, offset: { z: radius } },
              child: { part: "vane", align: { y: "min", z: "min" } },
            },
          ] as const)
        : []),
    ],
    sites: touching([
      {
        id: "shaftGrip",
        symmetry: "round",
        at: { part: "shaft", facing: pinched },
        aperture: diameter,
        length: wood,
      },
      {
        id: "nockGrip",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: pinch },
          facing: pinched,
        },
        aperture: diameter,
        length: pinch,
      },
      {
        id: "nock",
        at: {
          part: "shaft",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      {
        id: "tip",
        at: { part: headed ? "head" : "shaft", align: { y: "max" } },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: headed ? "composite" : material,
      ...(headed ? { acoustic: "metal" as const } : {}),
      rests: material,
      ground: params.ground,
      ...(params.dragCoefficient === undefined
        ? {}
        : {
            drag: {
              coefficient: quantity<Dimension>("dragCoefficient"),
              area: { type: "circle", diameter },
            },
          }),
    },
  };
}

type Dimension = AutoMovieArchetypeProjectile.Dimension;
