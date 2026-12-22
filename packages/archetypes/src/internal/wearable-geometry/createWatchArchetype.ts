import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import { declareWatchCrown } from "../watch-style/declareWatchCrown";
import { declareWatchStrap } from "../watch-style/declareWatchStrap";
import { drawWearable } from "./drawWearable";

/** A wristwatch resting dial up, its strap flat or closed round a wrist. */
export function createWatchArchetype(
  params: AutoMovieArchetypeWatch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWatch.Affordance,
  AutoMovieArchetypeWatch.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const thickness = { dimension: "thickness" } as const;
  const caseLength = { dimension: "caseLength" } as const;
  const { crownSide, ...drawn } = params;
  const strap = declareWatchStrap(params.wristDiameter !== undefined);
  const crown =
    params.crownDiameter === undefined
      ? null
      : declareWatchCrown(crownSide === "left");
  return {
    type: "model", id: params.id ?? "wearable", location: params.location,
    name: "watch",
    draw: drawWearable("watch", drawn, seed),
    parts: [
      strap.part,
      {
        id: "case",
        shape: { type: "box", width, height, depth: caseLength },
        color: "#b9bcc0",
      },
      ...(crown === null ? [] : [crown.part]),
    ],
    connections: strap.connections,
    ...(crown === null ? {} : { joints: [crown.joint] }),
    sites: [
      {
        id: "hold",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "case",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: width,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: { part: "case", align: { y: "max" } },
        width,
        depth: caseLength,
      },
      {
        id: "bezel",
        kind: "surface",
        direction: "normal",
        at: { part: "case", align: { y: "max", z: "min" } },
        width,
        depth: thickness,
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          ...strap.wear,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "clasp",
        kind: "socket",
        at: strap.clasp,
      },
      ...(crown === null ? [] : [crown.site]),
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
