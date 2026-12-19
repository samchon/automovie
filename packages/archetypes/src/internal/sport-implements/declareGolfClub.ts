import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { GOLF_CLUB_GRIP_LENGTH } from "./GOLF_CLUB_GRIP_LENGTH";
import { GOLF_CLUB_HEAD_HEIGHT } from "./GOLF_CLUB_HEAD_HEIGHT";
import { GOLF_CLUB_SHAFT } from "./GOLF_CLUB_SHAFT";

/** A head resting on its sole with the shaft and grip rising from its heel. */
export function declareGolfClub(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeGolfClub.Dimension,
    { kind: AutoMovieArchetypeGolfClub.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGolfClub.Affordance,
  AutoMovieArchetypeGolfClub.Dimension
> {
  const { length, headWidth, headDepth, gripDiameter, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeGolfClub.Dimension, number>
    >;
  const { kind } = dimensions.choices;
  const hands = [
    { name: "primaryGrip", share: 1 / 4 },
    { name: "supportGrip", share: 3 / 4 },
  ] as const;
  const neck: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -GOLF_CLUB_GRIP_LENGTH },
      ],
    },
    { length },
  );
  const wrapped: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { gripDiameter: 1 } }] },
    { gripDiameter },
  );
  const held = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  };
  return {
    id,
    name: kind,
    dimensions,
    parts: [
      {
        id: "head",
        color: kind === "driver" ? "#2c2f33" : "#b8bcc2",
        density: 2,
        shape: {
          type: "box",
          width: headWidth,
          height: GOLF_CLUB_HEAD_HEIGHT[kind],
          depth: headDepth,
        },
      },
      {
        id: "shaft",
        color: "#8a8d91",
        shape: {
          type: "strut",
          radius: GOLF_CLUB_SHAFT / 2,
          from: { part: "head", align: { x: "min", y: "max" } },
          to: { part: null, offset: { y: neck } },
        },
      },
      {
        id: "grip",
        color: "#1d1f22",
        shape: {
          type: "strut",
          radius: wrapped,
          from: { part: "shaft", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "head", align: { x: "min", y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "grip", axes: "model", facing: held },
        grip: "two-hand",
        aperture: gripDiameter,
        length: GOLF_CLUB_GRIP_LENGTH,
      },
      ...hands.map(
        ({
          name,
          share,
        }): IAutoMovieModelSite<AutoMovieArchetypeGolfClub.Affordance> => ({
          id: name,
          kind: "handle",
          symmetry: "round",
          at: {
            part: "grip",
            axes: "model",
            align: { y: { share } },
            facing: held,
          },
          grip: "power",
          aperture: gripDiameter,
          length: GOLF_CLUB_GRIP_LENGTH / 2,
        }),
      ),
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "head",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: headWidth,
      },
      {
        id: "head",
        kind: "surface",
        direction: "along",
        at: { part: "head", facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
