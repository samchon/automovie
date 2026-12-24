import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeVaultingPole } from "../../models/sport/equipment/AutoMovieArchetypeVaultingPole";
import { touching } from "../contact-surfaces/touching";
import { VAULTING_POLE_BREAK } from "./VAULTING_POLE_BREAK";
import { VAULTING_POLE_STAGES } from "./VAULTING_POLE_STAGES";
import { VAULTING_POLE_TOLERANCE } from "./VAULTING_POLE_TOLERANCE";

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
        color: "#d8c23a",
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
        kind: "surface",
        direction: "along",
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
          kind: "handle",
          symmetry: "round",
          materialPart: "link",
          at: {
            part: "link",
            align: { y: "min" },
            offset: { y },
            facing: taken,
            axes: "model",
          },
          grip: "power",
          aperture: diameter,
          length: params.handLength,
        }),
      ),
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: { part: "link", facing: taken, axes: "model" },
        grip: "two-hand",
        aperture: diameter,
        length,
      },
    ]),
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
