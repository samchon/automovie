import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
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
  const width = quantity("width");
  const caseLength = quantity("caseLength");
  const strap = declareWatchStrap(params.wristDiameter !== undefined);
  const crown =
    params.crownDiameter === undefined
      ? null
      : declareWatchCrown(params.crownSide === "left");
  return {
    type: "model",
    id: params.id ?? "wearable",
    location: params.location,
    name: "watch",
    draw: drawWearable("watch", params, seed),
    parts: [
      ...strap.parts,
      {
        id: "case",
        shape: {
          type: "box",
          width,
          height: quantity("height"),
          depth: caseLength,
        },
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
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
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
        at: {
          part: "case",
          align: { y: "max", z: "min" },
          offset: { z: scaled(0.05, caseLength) },
        },
        width,
        depth: scaled(0.1, caseLength),
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          ...strap.wear,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      strap.clasp,
      ...(crown === null ? [] : [crown.site]),
    ],
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
