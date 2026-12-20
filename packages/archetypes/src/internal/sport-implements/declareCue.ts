import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";

/** A butt and a shaft in two narrowing steps, lying on the floor along X. */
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
  const quarter = ({ operator: "*", left: length, right: 0.25 } as const);
  const half = ({ operator: "*", left: length, right: 0.5 } as const);
  const back = ({ operator: "+", left: { operator: "*", left: butt, right: 3 / 8 }, right: { operator: "*", left: tip, right: 1 / 8 } } as const);
  const front = ({ operator: "+", left: { operator: "*", left: butt, right: 1 / 8 }, right: { operator: "*", left: tip, right: 3 / 8 } } as const);
  const along = { x: 1, y: 0, z: 0 };
  // The shaft screws into the butt's end; the butt's `+Y` runs along the cue.
  const joint = { part: "butt", align: { y: "max" } } as const;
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
        // Each half of the shaft takes the taper's radius at its middle.
        id: "shaft-back",
        color: "#e8d8b8",
        shape: {
          type: "strut",
          radius: back,
          from: joint,
          to: { ...joint, offset: { y: quarter } },
        },
      },
      {
        id: "shaft-front",
        color: "#e8d8b8",
        shape: {
          type: "strut",
          radius: front,
          from: { part: "shaft-back", align: { y: "max" } },
          to: { ...joint, offset: { y: half } },
        },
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
          part: "shaft-back",
          align: { y: "max" },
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
          part: "shaft-front",
          align: { y: "max" },
          axes: "model",
          facing: { out: along, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
