import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import type { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";

/** Three colour bands on one taper, with a measured square foot plate. */
export function declareTrafficCone(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStreetFixture.Dimension>,
  params: { location: IAutoMovieCompilerLocation; id?: string },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTrafficCone.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const base = { dimension: "base" } as const;
  const baseHeight = { dimension: "baseHeight" } as const;
  const foot = { dimension: "foot" } as const;
  const tip = { dimension: "tip" } as const;
  type Value = IAutoMovieModelDeclaration.IBind<number, AutoMovieArchetypeStreetFixture.Dimension>;
  const taper: Value = { operator: "-", left: height, right: baseHeight };
  const section = (share: number) => ({
    segments: 32,
    y: { operator: "+", left: baseHeight, right: { operator: "*", left: share, right: taper } },
    radius: {
      operator: "+",
      left: { operator: "*", left: (1 - share) / 2, right: foot },
      right: { operator: "*", left: share / 2, right: tip },
    },
  }) as const;
  const sections = [section(0), section(1 / 3), section(2 / 3), section(1)] as const;
  const steps = [
    { id: "cone-1", color: "#ff6a13", outer: [sections[0], sections[1]] },
    { id: "cone-2", color: "#f2f2f2", outer: [sections[1], sections[2]] },
    { id: "cone-3", color: "#ff6a13", outer: [sections[2], sections[3]] },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "trafficCone",
    name: "traffic cone",
    draw,
    parts: [
      {
        id: "base",
        color: "#1d1d1d",
        shape: { type: "box", width: base, height: baseHeight, depth: base },
      },
      ...steps.map(({ id, color, outer }) => ({
        id, color, shape: { type: "loft" as const, outer },
      })),
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      ...steps.map(({ id }) => ({ parent: { part: null }, child: { part: id } })),
    ],
    sites: [
      {
        id: "top",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "cone-3",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: tip,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
