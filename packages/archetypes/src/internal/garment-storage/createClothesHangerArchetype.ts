import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";
import { drawGarmentStorage } from "./drawGarmentStorage";

/** A shaped wooden clothes hanger: bent hook, rounded shoulders and trouser bar. */
export function createClothesHangerArchetype(
  params: AutoMovieArchetypeGarmentStorage.IClothesHangerParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGarmentStorage.Affordance,
  AutoMovieArchetypeGarmentStorage.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const stock = { dimension: "stock" } as const;
  const hookWire = { dimension: "hookWire" } as const;
  const hookRadius = { dimension: "hookRadius" } as const;
  const mass = { dimension: "mass" } as const;
  const halfWidth = { operator: "/", left: width, right: 2 } as const;
  const halfStock = { operator: "/", left: stock, right: 2 } as const;
  const halfThickness = { operator: "/", left: thickness, right: 2 } as const;
  const halfWire = { operator: "/", left: hookWire, right: 2 } as const;
  const twoRadius = { operator: "*", left: 2, right: hookRadius } as const;
  const hookCenterY = {
    operator: "-",
    left: { operator: "-", left: height, right: hookRadius },
    right: halfWire,
  } as const;
  const shoulderY = {
    operator: "-",
    left: { operator: "-", left: height, right: twoRadius },
    right: hookWire,
  } as const;
  const barY = halfStock;
  const barFree = { operator: "-", left: width, right: stock } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "garmentStorage",
    name: "clothes hanger",
    draw: drawGarmentStorage("clothesHanger", params, seed),
    parts: [
      {
        id: "hook",
        shape: {
          type: "path",
          radius: halfWire,
          round: true,
          points: [
            { x: 0, y: shoulderY, z: 0 },
            {
              center: { x: 0, y: hookCenterY },
              radii: { x: hookRadius, y: hookRadius },
              from: 270,
              to: 540,
              segments: 16,
            },
          ],
        },
        color: "#9aa0a6",
      },
      {
        id: "shoulder-left",
        shape: {
          type: "oval",
          across: halfStock,
          along: halfThickness,
          sides: 12,
          latitudes: 1,
          from: { part: null, offset: { y: shoulderY } },
          to: { part: null, offset: { x: halfWidth, y: barY } },
        },
        color: "#b08a60",
      },
      {
        id: "shoulder-right",
        shape: {
          type: "oval",
          across: halfStock,
          along: halfThickness,
          sides: 12,
          latitudes: 1,
          from: { part: null, offset: { y: shoulderY } },
          to: { part: null, offset: { x: { operator: "*", left: -1, right: halfWidth }, y: barY } },
        },
        color: "#b08a60",
      },
      {
        id: "trouser-bar",
        shape: {
          type: "strut",
          radius: halfStock,
          from: {
            part: null,
            offset: { x: { operator: "*", left: -1, right: halfWidth }, y: barY },
          },
          to: { part: null, offset: { x: halfWidth, y: barY } },
        },
        color: "#b08a60",
      },
    ],
    sites: [
      {
        id: "hook",
        kind: "hook",
        at: {
          part: "hook",
          align: { x: "center", y: "max", z: "center" },
          axes: "model",
          offset: { y: { operator: "*", left: -1, right: hookWire } },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "shoulderLeft",
        kind: "surface",
        at: {
          part: "shoulder-left",
          station: { at: 0.5, angle: 0 },
        },
      },
      {
        id: "shoulderRight",
        kind: "surface",
        at: {
          part: "shoulder-right",
          station: { at: 0.5, angle: 180 },
        },
      },
      {
        id: "trouserBar",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "trouser-bar",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        radius: halfStock,
        length: barFree,
      },
    ],
    physics: { mass, material: "wood" },
  };
}
