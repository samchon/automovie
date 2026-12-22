import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeFingerRing } from "../../models/props/equipment/AutoMovieArchetypeFingerRing";
import { FINGER_RING_BANDS } from "./FINGER_RING_BANDS";
import { FINGER_RING_PIECES } from "./FINGER_RING_PIECES";
import { FINGER_RING_UNITS } from "./FINGER_RING_UNITS";

/** A plain ring of round wire in the XY plane, the finger along Z. */
export function createFingerRingArchetype(
  params: AutoMovieArchetypeFingerRing.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFingerRing.Affordance,
  AutoMovieArchetypeFingerRing.Dimension
> {
  const circumference = { dimension: "circumference" } as const;
  const wire = { dimension: "wire" } as const;
  const mass = { dimension: "mass" } as const;
  const tube = { operator: "*", left: 0.5, right: wire } as const;
  const radius = {
    operator: "+", left: { operator: "/", left: circumference, right: 2 * Math.PI }, right: tube,
  } as const;
  return {
    type: "model", location: params.location, id: params.id ?? "fingerRing",
    name: "finger ring",
    draw: {
      family: "fingerRing",
      units: FINGER_RING_UNITS,
      seed,
      fixed: params,
      bands: FINGER_RING_BANDS,
      limits: {
        wire: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Round wire diameter." },
        mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Measured ring on the scale." },
      },
    },
    parts: [
      {
        id: "band",
        shape: {
          type: "torus",
          radius,
          tube, radii: "face", round: true,
          segments: FINGER_RING_PIECES,
        },
        color: "#d4af37",
      },
    ],
    connections: [
      { parent: { part: null, turn: { x: 90 } }, child: { part: "band" } },
    ],
    joints: [
      {
        id: "spin",
        kind: "wheel",
        at: {
          part: "band",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: 360,
        carries: ["band"],
        rides: null,
      },
    ],
    sites: [
      ...([
        ["bandLeft", 1],
        ["bandRight", -1],
      ] as const).map(([side, sign]) => ({
        id: side,
        kind: "handle" as const,
        symmetry: "none" as const,
        at: {
          part: "band",
          axes: "model" as const,
          offset: { x: { operator: "*", left: sign, right: radius } as const },
          facing: {
            out: { x: sign, y: 0, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
        },
        grip: "precision" as const,
        aperture: wire,
      })),
      {
        id: "wear",
        kind: "socket",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
        depth: wire,
      },
      {
        id: "hold",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: radius },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: wire,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
