import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeGolfClub } from "../../sport/equipment/AutoMovieArchetypeGolfClub";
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
    { name: "primaryGrip", y: -GOLF_CLUB_GRIP_LENGTH / 4 },
    { name: "supportGrip", y: GOLF_CLUB_GRIP_LENGTH / 4 },
  ] as const;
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
          to: { part: null, offset: { y: length - GOLF_CLUB_GRIP_LENGTH } },
        },
      },
      {
        id: "grip",
        color: "#1d1f22",
        shape: {
          type: "strut",
          radius: gripDiameter / 2,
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
          y,
        }): IAutoMovieModelSite<AutoMovieArchetypeGolfClub.Affordance> => ({
          id: name,
          kind: "handle",
          symmetry: "round",
          at: { part: "grip", axes: "model", offset: { y }, facing: held },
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
