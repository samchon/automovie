import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
import { drawMobilityAid } from "./drawMobilityAid";
import { mobilityAidConstructionMetal } from "./mobilityAidConstructionMetal";

/**
 * A four-legged walking frame with a hand grip along each side and a bar across
 * its front, open toward the user at `-Z`.
 */
export function createWalkerArchetype(
  params: AutoMovieArchetypeWalker.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWalker.Affordance,
  AutoMovieArchetypeWalker.Dimension
> {
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const wheelWidth = { dimension: "wheelWidth" } as const;
  // Drive's 10210/10211 have five-inch wheels in front and plain feet behind.
  const wheel = 0.0635;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const x = { operator: "*", left: 0.5, right: { operator: "-", left: width, right: diameter } } as const;
  const z = { operator: "-", left: { operator: "*", left: 0.5, right: depth }, right: wheel } as const;
  const right = { operator: "*", left: -1, right: x } as const;
  const backZ = { operator: "*", left: -0.5, right: { operator: "-", left: depth, right: diameter } } as const;
  const top = { operator: "-", left: height, right: radius } as const;
  const run = { operator: "-", left: z, right: backZ } as const;
  const grips = [
    { id: "leftGrip", back: "legBackLeft", front: "legFrontLeft", inward: -1 },
    { id: "rightGrip", back: "legBackRight", front: "legFrontRight", inward: 1 },
  ] as const;
  return {
    type: "model", id: params.id ?? "mobilityAid", location: params.location,
    name: "walking frame",
    draw: drawMobilityAid("walker", params, seed),
    parts: [
      ...(
        [
          { id: "legFrontLeft", foot: { x, z, y: wheel } },
          { id: "legFrontRight", foot: { x: right, z, y: wheel } },
          { id: "legBackLeft", foot: { x, z: backZ } },
          { id: "legBackRight", foot: { x: right, z: backZ } },
        ] as const
      ).map(
        ({ id, foot }) =>
          ({
            id,
            shape: {
              type: "strut",
              radius,
              from: { part: null, offset: foot },
              to: { part: null, offset: { ...foot, y: top } },
            },
            color: mobilityAidConstructionMetal,
          }) as const,
      ),
      {
        id: "front",
        shape: {
          type: "strut",
          radius,
          from: { part: "legFrontRight", align: { y: "max" } },
          to: { part: "legFrontLeft", align: { y: "max" } },
        },
        color: mobilityAidConstructionMetal,
      },
      ...grips.map(({ front, inward }) => ({
        id: front + "Wheel",
        color: "#27272a",
        shape: {
          type: "strut", radius: wheel,
          from: {
            part: front, align: { y: "min" }, axes: "model",
            offset: { x: { operator: "*", left: inward, right: radius } },
          },
          to: {
            part: front, align: { y: "min" }, axes: "model",
            offset: { x: { operator: "*", left: inward, right: { operator: "+", left: radius, right: wheelWidth } } },
          },
        },
      } as const)),
      ...grips.map(
        ({ id, back, front }) =>
          ({
            id,
            shape: {
              type: "strut",
              radius,
              from: { part: back, align: { y: "max" } },
              to: { part: front, align: { y: "max" } },
            },
            color: "#2c2f33",
          }) as const,
      ),
    ],
    sites: [
      ...grips.map(
        ({ id }) =>
          ({
            id,
            kind: "handle",
            symmetry: "round",
            at: {
              part: id,
              axes: "model",
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            grip: "power",
            aperture: diameter,
            length: run,
          }) as const,
      ),
      {
        id: "tip",
        kind: "surface",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
