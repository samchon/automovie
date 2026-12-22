import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrawerUnit } from "../../models/furniture/AutoMovieArchetypeDrawerUnit";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { declareStorageFaces } from "./declareStorageFaces";
import { drawStorage } from "./drawStorage";

/**
 * A front's thickness, how far a pull stands off it and how thick its bar is,
 * and a pull's length, authored, metres.
 */
const PANEL: number = 0.02;
const PULL: number = 0.012;
const GRIP: number = 0.12;

/**
 * A chest of three drawers with bar pulls, or the HON 510's four drawers. No
 * source read places the filing cabinet's handles.
 */
export function createDrawerUnitArchetype(
  params: AutoMovieArchetypeDrawerUnit.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDrawerUnit.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const draw = drawStorage(params.kind, params, seed);
  type Node<T> = IAutoMovieModelDeclaration.INode<T, AutoMovieArchetypeStorage.Dimension>;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const travel = { dimension: "travel" } as const;
  const chest = params.kind === "chest";
  const drawers = chest ? 3 : 4;
  const pitch = { operator: "/", left: height, right: drawers } as const;
  const carcass = { operator: "-", left: depth, right: PANEL } as const;
  const boxWidth = { operator: "-", left: width, right: 0.06 } as const;
  const boxHeight = { operator: "-", left: pitch, right: 0.06 } as const;
  const boxDepth = { operator: "-", left: depth, right: PANEL + 0.03 } as const;
  const frontWidth = { operator: "-", left: width, right: 0.02 } as const;
  const frontHeight = { operator: "-", left: pitch, right: 0.02 } as const;
  const rear = { operator: "*", left: depth, right: -0.5 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "storage",
    name: chest ? "chest of drawers" : "filing cabinet",
    draw,
    parts: [
      {
        id: "carcass",
        shape: { type: "box", width, height, depth: carcass },
        color: chest ? "#9b7a55" : "#8f979e",
        // Authored, against the other parts: the carcass is hollow.
        density: 0.3,
      },
      {
        id: "box",
        shape: {
          type: "box",
          width: boxWidth,
          height: boxHeight,
          depth: boxDepth,
        },
        color: "#c9a77c",
        // Authored, against the other parts: a drawer is an open box.
        density: 0.1,
      },
      {
        id: "front",
        shape: {
          type: "box",
          width: frontWidth,
          height: frontHeight,
          depth: PANEL,
        },
        color: chest ? "#b08a60" : "#8f979e",
      },
      ...(chest
        ? [
            {
              id: "pull",
              shape: {
                type: "strut",
                radius: PULL / 2,
                from: {
                  part: "front",
                  align: { z: "max" },
                  offset: { x: -GRIP / 2, z: PULL },
                },
                to: {
                  part: "front",
                  align: { z: "max" },
                  offset: { x: GRIP / 2, z: PULL },
                },
              },
              color: "#55595f",
            } satisfies Node<IAutoMovieModelElement>,
          ]
        : []),
    ],
    // The drawers stand a pitch apart up the carcass's front, each in its own
    // half-pitch.
    repeats: [
      {
        parts: chest ? ["box", "front", "pull"] : ["box", "front"],
        at: { part: "carcass", align: { y: "min", z: "max" } },
        course: {
          type: "line",
          along: "y",
          align: "min",
          length: height,
          space: "around",
        },
        count: drawers,
        first: 1,
        joints: [
          {
            id: "drawer",
            kind: "slider",
            at: {
              part: null,
              offset: { z: chest ? PANEL + PULL : PANEL },
              facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
            },
            travel,
            carries: chest ? ["front", "pull", "box"] : ["front", "box"],
          },
        ],
        sites: chest
          ? [
              {
                id: "pull",
                kind: "handle",
                symmetry: "none",
                at: {
                  part: "front",
                  align: { z: "max" },
                  offset: { z: PULL },
                  facing: {
                    out: { x: 0, y: 0, z: 1 },
                    along: { x: 1, y: 0, z: 0 },
                  },
                },
                grip: "power",
                aperture: PULL,
                length: GRIP,
              },
            ]
          : [],
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: rear } },
        child: { part: "carcass", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: null },
        child: { part: "box", align: { z: "max" } },
      },
      {
        parent: { part: null },
        child: { part: "front", align: { z: "min" } },
      },
    ],
    sites: declareStorageFaces(width, height, depth),
    physics: {
      mass,
      material: "composite",
      acoustic: chest ? "wood" : "metal",
    },
  };
}
