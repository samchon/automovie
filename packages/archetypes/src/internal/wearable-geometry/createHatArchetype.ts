import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { drawWearable } from "./drawWearable";

/** A hat standing on its round brim, the crown toward `+Y`. */
export function createHatArchetype(
  params: AutoMovieArchetypeHat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHat.Affordance,
  AutoMovieArchetypeHat.Dimension
> {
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
  const segments = 32;
  return {
    type: "model", id: params.id ?? "wearable", location: params.location,
    name: "hat",
    draw: drawWearable("hat", params, seed),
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
      {
        id: "hold",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { x: hold, y: { operator: "*", left: 0.5, right: thickness } },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: thickness,
      },
      // The crown's inside top, which rests on the head.
      {
        id: "wear",
        kind: "socket",
        at: {
          part: null, offset: { y: seat },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
