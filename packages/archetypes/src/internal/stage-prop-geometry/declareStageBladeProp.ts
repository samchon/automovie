import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageBladeProp } from "../../props/equipment/AutoMovieArchetypeStageBladeProp";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IStageBladeProfile } from "./IStageBladeProfile";
import { STAGE_BLADE_GUARD_DEPTH } from "./STAGE_BLADE_GUARD_DEPTH";
import { STAGE_BLADE_PROFILES } from "./STAGE_BLADE_PROFILES";

/**
 * A padded blade standing on its handle's end: a grip, a round shaft and a ball
 * at the tip. A longsword has a crossguard and every other silhouette a round
 * one, with a knuckle bow on the sabre and a binding on the shinai.
 */
export function declareStageBladeProp(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStageBladeProp.Dimension,
    { kind: AutoMovieArchetypeStageBladeProp.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageBladeProp.Affordance,
  AutoMovieArchetypeStageBladeProp.Dimension
> {
  const { kind } = dimensions.choices;
  const { length } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageBladeProp.Dimension, number>
  >;
  const profile: IStageBladeProfile = STAGE_BLADE_PROFILES[kind];
  const grip: number = AutoMovieCoreModelCompiler.derive(
    { most: 0.016, terms: [{ factor: 0.021, powers: { length: 1 } }] },
    { length },
  );
  const handle: number = sumArchetypeTerms([profile.grip, length]);
  const shaft: number = sumArchetypeTerms([profile.shaft, length]);
  const guard: number = sumArchetypeTerms([profile.guard, length]);
  const depth: number = sumArchetypeTerms([STAGE_BLADE_GUARD_DEPTH, length]);
  const top = { part: "grip", align: { y: "max" } } as const;

  return {
    id,
    name: `padded ${kind} stage prop`,
    dimensions,
    parts: [
      {
        id: "grip",
        color: "#45465e",
        shape: {
          type: "cylinder",
          radius: grip,
          height: handle,
        },
      },
      {
        id: "shaft",
        color: profile.color,
        shape: {
          type: "strut",
          radius: shaft,
          from: top,
          to: { part: "endCap" },
        },
      },
      {
        id: "endCap",
        color: "#fff0b2",
        shape: { type: "sphere", radius: sumArchetypeTerms([profile.cap, length]) },
      },
      kind === "longsword"
        ? {
            id: "guard",
            color: "#6f6687",
            shape: {
              type: "strut",
              radius: depth,
              round: true,
              from: { ...top, offset: { x: sumArchetypeTerms([-1, guard]) } },
              to: { ...top, offset: { x: guard } },
            },
          }
        : {
            id: "guard",
            color: "#6f6687",
            shape: { type: "cylinder", radius: guard, height: depth },
          },
      ...(kind === "sabre"
        ? ([
            {
              id: "guardBow",
              color: "#6f6687",
              shape: {
                type: "strut",
                radius: depth,
                round: true,
                from: { ...top, offset: { x: sumArchetypeTerms([0.82, guard]) } },
                to: { part: null, offset: { x: sumArchetypeTerms([0.45, guard]), y: depth } },
              },
            },
          ] as const)
        : []),
      ...(kind === "shinai"
        ? ([
            {
              id: "binding",
              color: "#fff0b2",
              shape: {
                type: "strut",
                radius: sumArchetypeTerms([1, shaft], [0.003]),
                from: { part: null, offset: { y: sumArchetypeTerms([0.74, length]) } },
                to: { part: null, offset: { y: sumArchetypeTerms([0.77, length]) } },
              },
            },
          ] as const)
        : []),
    ],
    connections: [
      { parent: { part: null }, child: { part: "grip", align: { y: "min" } } },
      {
        parent: { part: null, offset: { y: length } },
        child: { part: "endCap", align: { y: "max" } },
      },
      ...(kind === "longsword"
        ? []
        : ([
            { parent: top, child: { part: "guard", align: { y: "min" } } },
          ] as const)),
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "grip",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: profile.hold,
        aperture: sumArchetypeTerms([2, grip]),
        length: handle,
      },
      {
        id: "point",
        kind: "surface",
        direction: "along",
        at: { part: "endCap", align: { y: "max" } },
      },
      ...(profile.edge === undefined
        ? []
        : ([
            {
              id: "edge",
              kind: "ledge",
              direction: "normal",
              at: {
                part: null,
                offset: {
                  y: sumArchetypeTerms([0.5, sumArchetypeTerms([1, profile.edge[0]], [1, profile.edge[1]]), length]),
                  z: shaft,
                },
                facing: {
                  out: { x: 0, y: 0, z: 1 },
                  along: { x: 0, y: 1, z: 0 },
                },
              },
              length: sumArchetypeTerms([1, sumArchetypeTerms([1, profile.edge[1]], [-1, profile.edge[0]]), length]),
            },
          ] as const)),
    ],
    physics: { mass: 0.2, material: "foam" },
  };
}
