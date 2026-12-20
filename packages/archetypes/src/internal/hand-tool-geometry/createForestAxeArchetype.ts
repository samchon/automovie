import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeForestAxe } from "../../models/props/tool/AutoMovieArchetypeForestAxe";
import { FOREST_AXE_BANDS } from "./FOREST_AXE_BANDS";
import { FOREST_AXE_HEAD_THICKNESS } from "./FOREST_AXE_HEAD_THICKNESS";
import { FOREST_AXE_HICKORY } from "./FOREST_AXE_HICKORY";
import { LONG_IMPLEMENT_DRAW_UNITS } from "./LONG_IMPLEMENT_DRAW_UNITS";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";

/**
 * A forest axe standing on its head, the edge toward `+Z` and the poll set back
 * from the back of the handle by the measured inset.
 *
 * The head has its read mass. The handle weighs the rest of the axe as a round
 * bar of solid hickory, which gives its diameter.
 */
export function createForestAxeArchetype(
  params: AutoMovieArchetypeForestAxe.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeForestAxe.Affordance,
  LongImplementDrawDimension
> {
  const length = { dimension: "length" } as const;
  const edge = { dimension: "edge" } as const;
  const headLength = { dimension: "headLength" } as const;
  const headMass = { dimension: "headMass" } as const;
  const mass = { dimension: "mass" } as const;
  const pollInset = { dimension: "pollInset" } as const;
  const bare = { operator: "-", left: length, right: edge } as const;
  const held: IAutoMovieModelAnchor = {
    part: "shaft",
    facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
  };
  return {
    id: params.id ?? "longTool",
    type: "model",
    location: params.location,
    name: "forestAxe",
    draw: {
      family: "longTool",
      seed,
      fixed: params,
      units: LONG_IMPLEMENT_DRAW_UNITS,
      bands: FOREST_AXE_BANDS,
      choices: { kind: { value: "forestAxe", options: { forestAxe: {} } } },
      limits: {
        pollInset: {
          required: true, minimum: 0, maximum: "headLength", open: "maximum", unit: "m",
          source: "Measure from the poll to the back of the hickory handle.",
        },
      },
    },
    parts: [
      {
        id: "head",
        shape: {
          type: "box",
          width: FOREST_AXE_HEAD_THICKNESS,
          height: edge,
          depth: headLength,
        },
        color: "#6c7076",
        mass: headMass,
      },
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: { after: ["head"], density: FOREST_AXE_HICKORY },
          from: { part: null, offset: { y: edge } },
          to: { part: null, offset: { y: length } },
        },
        color: "#b98d5b",
      },
    ],
    connections: [
      {
        parent: { part: "shaft", align: { y: "min", z: "min" }, offset: { z: { operator: "*", left: -1, right: pollInset } }, axes: "model" },
        child: { part: "head", align: { y: "max", z: "min" } },
      },
    ],
    sites: [
      ...(["face", "edge", "strike"] as const).map(
        (id): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeForestAxe.Affordance>, LongImplementDrawDimension> => ({
          id,
          kind: "surface",
          direction: "normal",
          at: {
            part: "head",
            align: { z: "max" },
            facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
          },
          width: edge,
        }),
      ),
      {
        id: "point",
        kind: "surface",
        direction: "along",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: held,
        grip: "two-hand",
        aperture: { part: "shaft" },
        length: bare,
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: held,
        grip: "power",
        aperture: { part: "shaft" },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
