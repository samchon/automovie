import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSled } from "../../models/gym/AutoMovieArchetypeSled";
import { touching } from "../contact-surfaces/touching";
import { TRAINING_COLORS } from "./TRAINING_COLORS";

/** A weighted base running from the origin along Z, with two upright poles. */
export function declareSled(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeSled.Dimension>,
  params: Pick<AutoMovieArchetypeSled.IParams, "id" | "location" | "colors">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSled.Affordance,
  AutoMovieArchetypeSled.Dimension
> {
  const colors = { ...TRAINING_COLORS.sled, ...params.colors };
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const spacing = { dimension: "spacing" } as const;
  const base = { dimension: "base" } as const;
  const pole = { dimension: "pole" } as const;
  const inset = { dimension: "poleInset" } as const;
  const hand = { dimension: "hand" } as const;
  const poleMass = { dimension: "poleMass" } as const;
  const sides = [
    { name: "left", x: { operator: "*", left: 0.5, right: spacing } },
    { name: "right", x: { operator: "*", left: -0.5, right: spacing } },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "sled",
    name: "push sled",
    draw,
    parts: [
      {
        id: "base",
        color: colors.base,
        shape: { type: "box", width, height: base, depth: length },
      },
      ...sides.map(
        (
          { name, x },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeSled.Dimension> => ({
          id: `${name}Pole`,
          mass: poleMass,
          color: colors.poles,
          shape: {
            type: "strut",
            radius: { operator: "*", left: 0.5, right: pole },
            from: {
              part: "base",
              align: { y: "max", z: "min" },
              offset: { x, z: inset },
            },
            to: { part: null, offset: { x, y: height, z: inset } },
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "base", align: { y: "min", z: "min" } },
      },
    ],
    sites: touching([
      ...sides.map(
        (
          { name },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeSled.Affordance>, AutoMovieArchetypeSled.Dimension> => ({
          id: name,
          symmetry: "round",
          at: {
            part: `${name}Pole`,
            align: { y: "max" },
            axes: "model",
            offset: { y: { operator: "*", left: -1, right: hand } },
            facing: {
              out: { x: 0, y: 0, z: -1 },
              along: { x: 0, y: 1, z: 0 },
            },
          },
          aperture: pole,
          length: hand,
        }),
      ),
      {
        id: "top",
        at: { part: "base", align: { y: "max" } },
        width,
        depth: length,
      },
    ]),
    relations: [
      { type: "on", things: ["leftPole", "rightPole"], of: "base" },
      { type: "apart", things: ["leftPole"], from: ["rightPole"] },
      { type: "apart", things: [{ site: "left" }, { site: "right" }], from: ["base"] },
      { type: "above", things: [{ site: "left" }, { site: "right" }] },
    ],
    physics: { mass, material: "steel" },
  };
}
