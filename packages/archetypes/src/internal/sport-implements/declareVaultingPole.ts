import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeVaultingPole } from "../../models/sport/equipment/AutoMovieArchetypeVaultingPole";
import { touching } from "../contact-surfaces/touching";
import { SPORT_COLORS } from "./SPORT_COLORS";

/**
 * The longest link of the vaulting pole's chain, metres: Godot's even-length
 * tessellation halves a segment while it is longer than this (`Curve3D`'s
 * `tessellate_even_length`, `tolerance_length` 0.2; godotengine/godot
 * `scene/resources/curve.cpp`, `_bake_segment3d_even_length`, at
 * eabb9a63d4bc70cd87e50d6af152f841ea549972, MIT, "Copyright (c) 2014-present
 * Godot Engine contributors").
 */
const VAULTING_POLE_TOLERANCE: number = 0.2;

/**
 * The most times the vaulting pole chain's arc is halved: the same
 * tessellation's `max_stages`, 5.
 */
const VAULTING_POLE_STAGES: number = 5;

/**
 * The shortest chord a bending vaulting pole reaches, a share of its arc from
 * the plant end to the top hand: a fibreglass pole breaks when bent further
 * than to about 60 % of its length (Linthorne 2000, Sports Engineering
 * 3:205-218, "Flexible-pole model").
 */
const VAULTING_POLE_BREAK: number = 0.6;

/**
 * One round pole standing on its plant end, which bends between that end and the
 * upper hand.
 */
export function declareVaultingPole(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeVaultingPole.Dimension>,
  params: AutoMovieArchetypeVaultingPole.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVaultingPole.Affordance,
  AutoMovieArchetypeVaultingPole.Dimension
> {
  const colors = { ...SPORT_COLORS.vaultingPole, ...params.colors };
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const hold = { dimension: "hold" } as const;
  const spacing = { dimension: "spacing" } as const;
  const mass = { dimension: "mass" } as const;
  const top = ({
    operator: "+",
    left: length,
    right: { operator: "*", left: hold, right: -1 },
  } as const);
  const upper = ({
    operator: "+",
    left: {
      operator: "+",
      left: length,
      right: { operator: "*", left: hold, right: -1 },
    },
    right: -params.handLength / 2,
  } as const);
  const lower = ({
    operator: "+",
    left: {
      operator: "+",
      left: {
        operator: "+",
        left: length,
        right: { operator: "*", left: hold, right: -1 },
      },
      right: { operator: "*", left: spacing, right: -1 },
    },
    right: -params.handLength / 2,
  } as const);
  const radius = ({ operator: "*", left: diameter, right: 1 / 2 } as const);
  const grips = [
    { name: "topGrip", y: upper },
    { name: "lowerGrip", y: lower },
  ] as const;
  const taken = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "vaultingPole",
    name: "vaulting pole",
    draw,
    parts: [
      {
        id: "link",
        color: colors.pole,
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: length } },
        },
      },
    ],
    // The pole above the upper hand stays with the link below it.
    bends: [
      {
        id: "bend",
        part: "link",
        length: top,
        about: { x: 1, y: 0, z: 0 },
        shortest: params.bend?.shortest ?? VAULTING_POLE_BREAK,
        longest: params.bend?.longest ?? VAULTING_POLE_TOLERANCE,
        halvings: params.bend?.halvings ?? VAULTING_POLE_STAGES,
      },
    ],
    sites: touching([
      {
        id: "tip",
        materialPart: "link",
        at: {
          part: "link",
          align: { y: "min" },
          facing: {
            out: { x: 0, y: -1, z: 0 },
            along: { x: 1, y: 0, z: 0 },
          },
          axes: "model",
        },
      },
      ...grips.map(
        ({
          name,
          y,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeVaultingPole.Affordance>, AutoMovieArchetypeVaultingPole.Dimension> => ({
          id: name,
          symmetry: "round",
          materialPart: "link",
          at: {
            part: "link",
            align: { y: "min" },
            offset: { y },
            facing: taken,
            axes: "model",
          },
          aperture: diameter,
          length: params.handLength,
        }),
      ),
      {
        id: "shaft",
        symmetry: "round",
        at: { part: "link", facing: taken, axes: "model" },
        aperture: diameter,
        length,
      },
    ]),
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
