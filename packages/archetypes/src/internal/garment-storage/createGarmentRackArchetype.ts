import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";
import { drawGarmentStorage } from "./drawGarmentStorage";

/** A steel-tube garment rack: two upright posts on feet, a top rail and a lower rail. */
export function createGarmentRackArchetype(
  params: AutoMovieArchetypeGarmentStorage.IGarmentRackParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGarmentStorage.Affordance,
  AutoMovieArchetypeGarmentStorage.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const postDiameter = { dimension: "postDiameter" } as const;
  const railDiameter = { dimension: "railDiameter" } as const;
  const lowerRailHeight = { dimension: "lowerRailHeight" } as const;
  const mass = { dimension: "mass" } as const;
  const halfWidth = { operator: "/", left: width, right: 2 } as const;
  const halfDepth = { operator: "/", left: depth, right: 2 } as const;
  const halfPost = { operator: "/", left: postDiameter, right: 2 } as const;
  const halfRail = { operator: "/", left: railDiameter, right: 2 } as const;
  const postX = { operator: "-", left: halfWidth, right: halfPost } as const;
  const leftX = postX;
  const rightX = { operator: "*", left: -1, right: postX } as const;
  const railY = { operator: "-", left: height, right: halfRail } as const;
  const footY = halfPost;
  const postTop = railY;
  const railFree = {
    operator: "-",
    left: { operator: "-", left: width, right: postDiameter },
    right: postDiameter,
  } as const;
  const postFree = {
    operator: "-",
    left: { operator: "-", left: height, right: railDiameter },
    right: postDiameter,
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "garmentStorage",
    name: "garment rack",
    draw: drawGarmentStorage("garmentRack", params, seed),
    parts: [
      {
        id: "post-left",
        shape: {
          type: "strut",
          radius: halfPost,
          from: { part: null, offset: { x: leftX, y: footY } },
          to: { part: null, offset: { x: leftX, y: postTop } },
        },
        color: "#55595f",
      },
      {
        id: "post-right",
        shape: {
          type: "strut",
          radius: halfPost,
          from: { part: null, offset: { x: rightX, y: footY } },
          to: { part: null, offset: { x: rightX, y: postTop } },
        },
        color: "#55595f",
      },
      {
        id: "rail",
        shape: {
          type: "strut",
          radius: halfRail,
          from: { part: null, offset: { x: rightX, y: railY } },
          to: { part: null, offset: { x: leftX, y: railY } },
        },
        color: "#8a8f96",
      },
      {
        id: "lower-rail",
        shape: {
          type: "strut",
          radius: halfRail,
          from: { part: null, offset: { x: rightX, y: lowerRailHeight } },
          to: { part: null, offset: { x: leftX, y: lowerRailHeight } },
        },
        color: "#8a8f96",
      },
      {
        id: "foot-left",
        shape: {
          type: "strut",
          radius: halfPost,
          from: {
            part: null,
            offset: { x: leftX, y: footY, z: { operator: "*", left: -1, right: halfDepth } },
          },
          to: { part: null, offset: { x: leftX, y: footY, z: halfDepth } },
        },
        color: "#55595f",
      },
      {
        id: "foot-right",
        shape: {
          type: "strut",
          radius: halfPost,
          from: {
            part: null,
            offset: { x: rightX, y: footY, z: { operator: "*", left: -1, right: halfDepth } },
          },
          to: { part: null, offset: { x: rightX, y: footY, z: halfDepth } },
        },
        color: "#55595f",
      },
    ],
    stands: true,
    sites: [
      {
        id: "rail",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "rail",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        radius: halfRail,
        length: railFree,
      },
      {
        id: "leftPost",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "post-left",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        radius: halfPost,
        length: postFree,
      },
      {
        id: "rightPost",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "post-right",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        radius: halfPost,
        length: postFree,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
