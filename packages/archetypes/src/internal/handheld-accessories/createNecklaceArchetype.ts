import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeNecklace } from "../../models/props/equipment/AutoMovieArchetypeNecklace";
import { NECKLACE_BANDS } from "./NECKLACE_BANDS";
import { NECKLACE_CLASP } from "./NECKLACE_CLASP";
import { NECKLACE_PIECES } from "./NECKLACE_PIECES";
import { NECKLACE_SIDE } from "./NECKLACE_SIDE";
import { NECKLACE_UNITS } from "./NECKLACE_UNITS";

type NecklaceDimension =
  | AutoMovieArchetypeNecklace.Dimension
  | "semiBreadth"
  | "semiDepth";

/** The look of each kind, the thread's radius in metres and its hold's angle. */
const LOOKS = {
  chain: {
    name: "necklace",
    thread: 0.0015,
    color: "#d4af37",
    material: "steel",
    hold: (180 / Math.PI) * NECKLACE_CLASP,
  },
  ribbon: {
    name: "neck medal",
    thread: 0.004,
    color: "#1f4fa3",
    material: "composite",
    hold: (180 / Math.PI) * NECKLACE_SIDE,
  },
} as const;

/**
 * A rigid elliptical necklace lying in model XZ with its back at the origin and
 * its pendant toward `+Z`.
 *
 * The drawn length is the ellipse's perimeter and the drawn breadth its width
 * across the neck.
 */
export function createNecklaceArchetype(
  params: AutoMovieArchetypeNecklace.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeNecklace.Affordance> {
  const kind: AutoMovieArchetypeNecklace.Kind = params.kind ?? "chain";
  const draw: IAutoMovieModelDraw<
    NecklaceDimension,
    { kind: AutoMovieArchetypeNecklace.Kind }
  > = {
    family: kind === "ribbon" ? "neckMedal" : "necklace",
    units: {
      ...NECKLACE_UNITS,
      semiBreadth: "m",
      semiDepth: "m",
    },
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          chain: { bands: NECKLACE_BANDS.chain },
          ribbon: { bands: NECKLACE_BANDS.ribbon },
        },
      },
    },
    laws: {
      semiBreadth: {
        operator: "*",
        left: 0.5,
        right: { dimension: "breadth" },
      },
      semiDepth: {
        type: "ellipse-complement",
        perimeter: "length",
        x: "semiBreadth",
      },
    },
  };
  if (kind !== "chain" && kind !== "ribbon")
    return {
      type: "model",
      location: params.location,
      id: params.id ?? String(kind),
      name: String(kind),
      draw,
      parts: [],
      physics: { mass: { dimension: "mass" }, material: "steel" },
    };
  const { name, thread, color, material, hold } = LOOKS[kind];
  const semiBreadth = { dimension: "semiBreadth" } as const;
  const semiDepth = { dimension: "semiDepth" } as const;
  const radius = {
    operator: "*",
    left: 0.5,
    right: { dimension: "disc" },
  } as const;
  const aperture: number = 2 * thread;
  // The clear opening stays inside the thread on both sides.
  const openingWidth = {
    operator: "-",
    left: { dimension: "breadth" },
    right: 2 * thread,
  } as const;
  const openingHeight = {
    operator: "-",
    left: { operator: "*", left: 2, right: semiDepth },
    right: 2 * thread,
  } as const;
  /** A point of the loop, degrees round it from the back centre toward `+X`. */
  const round = (
    degrees: number,
  ): IAutoMovieModelAnchor & { part: string } => ({
    part: "loop",
    station: { arc: 0, angle: degrees - 90 },
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name,
    draw,
    parts: [
      {
        id: "loop",
        shape: {
          type: "path",
          radius: thread,
          closed: true,
          points: [
            {
              center: { x: 0, y: 0 },
              radii: {
                x: semiBreadth,
                y: semiDepth,
              },
              from: -90,
              to: 270,
              segments: NECKLACE_PIECES,
            },
          ],
        },
        color,
      },
      {
        id: "pendant",
        shape: {
          type: "cylinder",
          radius,
          height: 0.004,
        },
        color: "#c9a227",
      },
    ],
    connections: [
      {
        parent: { part: null, facing: { out: { x: 0, y: 0, z: -1 } } },
        child: round(0),
      },
      {
        // The disc lies in the loop's plane, its rim on the loop's front.
        parent: { ...round(180), reach: { y: radius } },
        child: { part: "pendant", turn: { x: 90 } },
      },
    ],
    sites: [
      {
        id: "wear",
        kind: "socket",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
      },
      {
        id: "front",
        kind: "socket",
        at: {
          part: "pendant",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "opening",
        kind: "aperture",
        at: {
          part: null,
          offset: { z: thread },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: openingWidth,
        height: openingHeight,
      },
      {
        id: "holdLeft",
        kind: "handle",
        symmetry: "round",
        at: round(hold),
        grip: "lateral",
        aperture,
      },
      {
        id: "holdRight",
        kind: "handle",
        symmetry: "round",
        at: round(-hold),
        grip: "lateral",
        aperture,
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material,
      acoustic: "metal",
    },
  };
}
