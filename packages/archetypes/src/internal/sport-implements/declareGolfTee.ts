import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeGolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";

/**
 * A drawn stem that flares into a shallow cup. Two undrawn cylinders bear on the
 * turf and at the cup's centre, clear of the lip and the incoming club.
 */
export function declareGolfTee(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeGolfTee.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<"seat", AutoMovieArchetypeGolfTee.Dimension> {
  const { height } = dimensions.values as Readonly<Record<"height", number>>;
  const stem: number = 0.0018;
  const head: number = 0.0055;
  const seat: number = 0.003;
  const lip: number = 0.00045;
  const neck: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { height: 1 } }, { factor: -0.003 }] },
    { height },
  );
  const shoulder: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { height: 1 } }, { factor: -0.0018 }] },
    { height },
  );
  const rim: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { height: 1 } }, { factor: lip }] },
    { height },
  );
  return {
    id,
    name: "golf tee",
    dimensions,
    parts: [
      {
        id: "tee",
        color: "#dca96c",
        shape: {
          type: "revolution",
          segments: 16,
          profile: [
            { x: 0, y: 0 },
            { x: stem, y: 0 },
            { x: stem, y: neck },
            { x: head, y: rim },
            { x: seat, y: height },
            { x: 0, y: height },
          ],
        },
      },
      {
        id: "stem",
        opacity: 0,
        shape: {
          type: "strut",
          radius: stem,
          from: { part: null },
          to: { part: null, offset: { y: shoulder } },
        },
      },
      {
        id: "cup",
        opacity: 0,
        shape: {
          type: "strut",
          radius: seat,
          from: { part: "stem", align: { y: "max" } },
          to: { part: null, offset: { y: height } },
        },
      },
    ],
    connections: [{ parent: { part: null }, child: { part: "tee" } }],
    sites: [
      {
        id: "seat",
        kind: "surface",
        at: { part: null, offset: { y: height } },
        width: 2 * seat,
        depth: 2 * seat,
      },
    ],
    physics: { density: 600, material: "wood" },
  };
}
