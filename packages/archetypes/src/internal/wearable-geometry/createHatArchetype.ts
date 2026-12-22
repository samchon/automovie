import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { createBaseballCap } from "../hat-style/createBaseballCap";
import { createBeanie } from "../hat-style/createBeanie";
import { hatPinch } from "../hat-style/hatPinch";
import { drawWearable } from "./drawWearable";

/** A hat standing on its round brim or rim, the crown toward `+Y`. */
export function createHatArchetype(
  params: AutoMovieArchetypeHat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHat.Affordance,
  AutoMovieArchetypeHat.Dimension
> {
  if (params.style === "baseballCap") return createBaseballCap(params, seed);
  if (params.style === "beanie") return createBeanie(params, seed);
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const thickness = { dimension: "thickness" } as const;
  const rim = { operator: "*", left: 0.5, right: width } as const;
  const crown = { operator: "*", left: 0.5, right: depth } as const;
  const inside = { operator: "-", left: crown, right: thickness } as const;
  const seat = { operator: "-", left: height, right: thickness } as const;
  const hold = { operator: "-", left: 0.02, right: rim } as const;
  const inset = { operator: "-", left: rim, right: 0.02 } as const;
  const lip = { operator: "*", left: 0.5, right: thickness } as const;
  const segments = 32;
  const { style, ...brimHat } = params;
  return {
    type: "model", id: params.id ?? "wearable", location: params.location,
    name: "hat",
    draw: drawWearable("hat", brimHat, seed),
    parts: [
      {
        id: "brim",
        shape: {
          type: "loft", closed: true,
          outer: [{ y: 0, radius: rim, segments }, { y: thickness, radius: rim, segments }],
          inner: [{ y: 0, radius: inside, segments }, { y: thickness, radius: inside, segments }],
        },
        color: "#3a3d42",
      },
      {
        id: "crown",
        shape: {
          type: "loft", closed: true,
          outer: [{ y: thickness, radius: crown, segments }, { y: seat, radius: crown, segments }],
          inner: [{ y: thickness, radius: inside, segments }, { y: seat, radius: inside, segments }],
        },
        color: "#3a3d42",
      },
      {
        id: "top",
        shape: {
          type: "loft",
          outer: [{ y: seat, radius: crown, segments }, { y: height, radius: crown, segments }],
        },
        color: "#3a3d42",
      },
    ],
    sites: [
      hatPinch(
        "hold",
        { x: hold, y: lip },
        { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        thickness,
      ),
      hatPinch(
        "leftBrim",
        { x: inset, y: lip },
        { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        thickness,
      ),
      hatPinch(
        "frontBrim",
        { y: lip, z: inset },
        { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        thickness,
      ),
      // The crown's inside top, which rests on the head.
      {
        id: "wear",
        kind: "socket",
        at: {
          part: null, offset: { y: seat },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "crownTop",
        kind: "socket",
        at: {
          part: null, offset: { y: height },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "band",
        kind: "socket",
        at: {
          part: null, offset: { y: thickness },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
