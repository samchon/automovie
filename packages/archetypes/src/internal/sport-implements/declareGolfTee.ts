import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeGolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";

/**
 * A drawn stem that flares into a shallow cup. Two undrawn cylinders bear on the
 * turf and at the cup's centre, clear of the lip and the incoming club. Every
 * size but the height is authored.
 */
export function declareGolfTee(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeGolfTee.Dimension>,
  params: AutoMovieArchetypeGolfTee.IParams,
): IAutoMovieModelDeclaration<"seat", AutoMovieArchetypeGolfTee.Dimension> {
  const height = { dimension: "height" } as const;
  const stem: number = 0.0018;
  const head: number = 0.0055;
  const seat: number = 0.003;
  const lip: number = 0.00045;
  const neck = ({ operator: "+", left: height, right: -0.003 } as const);
  const shoulder = ({ operator: "+", left: height, right: -0.0018 } as const);
  const rim = ({ operator: "+", left: height, right: lip } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "golfTee",
    name: "golf tee",
    draw,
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
    physics: { density: params.density, material: "wood" },
  };
}
