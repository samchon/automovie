import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { PROJECTILE_STEEL_OVER_ASH } from "../stage-prop-geometry/PROJECTILE_STEEL_OVER_ASH";
import { STAGE_TOKEN_NAMES } from "../stage-prop-geometry/STAGE_TOKEN_NAMES";

type Dimension = AutoMovieArchetypeProjectile.Dimension;

/** The feathers of an arrow and of a bolt whose author states no count. */
const VANES: Readonly<Record<"arrow" | "bolt", number>> = { arrow: 3, bolt: 2 };

/**
 * An arrow or a crossbow bolt upright on its nock: a shaft, the four-sided steel
 * head of a bolt or of an arrow whose author gives one, and the feathers whose
 * sizes the author gives.
 */
export function declareProjectileShaft(
  kind: "arrow" | "bolt",
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeProjectile.IParams,
  headed: boolean,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProjectile.Affordance,
  AutoMovieArchetypeProjectile.Dimension
> {
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const head = quantity<Dimension>("head");
  const headWidth = quantity<Dimension>("headWidth");
  const pinch = quantity<Dimension>("pinch");
  const wood = headed ? difference(length, head) : length;
  const radius = scaled(0.5, diameter);
  const material = params.material ?? "wood";
  const { fletching } = params;
  const count: number = fletching?.count ?? VANES[kind];
  const vanes: readonly number[] =
    fletching === undefined ? [] : Array.from({ length: count }, (_, i) => i);
  const pinched = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "projectile",
    name: STAGE_TOKEN_NAMES[kind],
    draw,
    parts: [
      {
        id: "shaft",
        // Another material brings its own look.
        ...(params.material === undefined ? { color: "#b98d5b" } : {}),
        surface: material,
        shape: { type: "cylinder", radius, height: wood },
      },
      ...(headed
        ? ([
            {
              id: "head",
              color: "#55595f",
              surface: "steel",
              ...(params.headMass === undefined
                ? { density: PROJECTILE_STEEL_OVER_ASH }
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
      ...vanes.map(
        (vane) =>
          ({
            id: `vane-${vane}`,
            color: "#d8d5cc",
            mass: scaled(1 / count, quantity<Dimension>("featherMass")),
            shape: {
              type: "box",
              width: quantity<Dimension>("featherThickness"),
              height: quantity<Dimension>("featherLength"),
              depth: quantity<Dimension>("featherHeight"),
            },
          }) as const,
      ),
    ],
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
      ...vanes.map(
        (vane) =>
          ({
            parent: {
              part: "shaft",
              align: { y: "min" },
              offset: { y: quantity<Dimension>("featherPlace") },
              turn: { y: (360 * vane) / count },
              reach: { z: radius },
            },
            child: { part: `vane-${vane}`, align: { y: "min", z: "min" } },
          }) as const,
      ),
    ],
    sites: touching([
      {
        id: "shaft",
        kind: "handle",
        symmetry: "round",
        at: { part: "shaft", facing: pinched },
        grip: "precision",
        aperture: diameter,
        length: wood,
      },
      {
        id: "nockGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: pinch },
          facing: pinched,
        },
        grip: "precision",
        aperture: diameter,
        length: pinch,
      },
      {
        id: "nock",
        kind: "socket",
        at: {
          part: "shaft",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      {
        id: "tip",
        kind: "surface",
        direction: "along",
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
