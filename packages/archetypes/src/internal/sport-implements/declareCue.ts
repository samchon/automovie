import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";

/** A straight butt and a shaft that tapers to the tip, lying on the floor along X. */
export function declareCue(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeCue.Dimension>,
  params: AutoMovieArchetypeCue.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCue.Affordance,
  AutoMovieArchetypeCue.Dimension
> {
  const length = { dimension: "length" } as const;
  const butt = { dimension: "butt" } as const;
  const tip = { dimension: "tip" } as const;
  const mass = { dimension: "mass" } as const;
  const y = ({ operator: "*", left: butt, right: 0.5 } as const);
  const start = ({ operator: "*", left: length, right: -0.5 } as const);
  const half = ({ operator: "*", left: length, right: 0.5 } as const);
  const along = { x: 1, y: 0, z: 0 };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cue",
    name: "pool cue",
    draw,
    parts: [
      {
        id: "butt",
        color: "#3b2414",
        shape: {
          type: "strut",
          radius: y,
          from: { part: null, offset: { x: start, y } },
          to: { part: null, offset: { y } },
        },
      },
      {
        id: "shaft",
        color: "#e8d8b8",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: 0, outer: y },
            { y: half, outer: { operator: "*", left: tip, right: 0.5 } },
          ],
        },
      },
    ],
    // The shaft screws into the butt's end; the butt's `+Y` runs along the cue.
    connections: [
      {
        parent: { part: "butt", align: { y: "max" } },
        child: { part: "shaft", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "butt",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "butt",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along },
        },
        grip: "power",
        aperture: butt,
        length: half,
      },
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along },
        },
        grip: "precision",
        length: half,
      },
      {
        id: "tip",
        kind: "socket",
        direction: "along",
        at: {
          part: "shaft",
          align: { y: "max" },
          axes: "model",
          facing: { out: along, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
