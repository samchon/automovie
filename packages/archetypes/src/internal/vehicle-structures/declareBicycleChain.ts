import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { AXLE } from "./AXLE";

/**
 * The chainring on the crank, the sprocket on the rear wheel and the chain over
 * both, on the bicycle's right.
 *
 * The chain is drawn where it lies and does not travel along itself.
 *
 * @param gear The gear the chain lies on; none leaves the drive out.
 * @param color The colour of all three.
 * @param build How they are made.
 */
export function declareBicycleChain(
  gear: AutoMovieArchetypeBicycle.IGear | undefined,
  color: string,
  build: AutoMovieArchetypeBicycle.IChain,
): {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];
  repeats: Node<IAutoMovieModelRepeat>[];
  /** What the crank carries. */
  driving: string[];
  /** What the rear wheel carries. */
  driven: string[];
} {
  if (gear === undefined)
    return { parts: [], connections: [], repeats: [], driving: [], driven: [] };
  const ring: number = (gear.chainring * build.pitch) / (2 * Math.PI);
  const sprocket: number = (gear.sprocket * build.pitch) / (2 * Math.PI);
  const x = scaled<Dimension>(-1, quantity<Dimension>("chainLine"));
  const height = quantity<Dimension>("bottomBracket");
  const steel = { color, density: MATERIAL_DENSITIES.steel };
  const front = { part: null, offset: { x, y: height }, ...AXLE };
  const back = { part: "axle-rear", offset: { x }, ...AXLE };
  return {
    parts: [
      {
        id: "chainring",
        ...steel,
        shape: {
          type: "tube",
          stations: [-0.5, 0.5].map((share) => ({
            y: share * build.plate,
            outer: ring,
            inner: build.ring * ring,
          })),
        },
      },
      {
        // In the frame of its own copy, from the crank's axle out to the ring.
        id: "chainring-arm",
        ...steel,
        shape: {
          type: "strut",
          radius: build.link,
          from: { part: null },
          to: { part: null, offset: { x: build.reach * ring } },
        },
      },
      {
        id: "sprocket",
        ...steel,
        shape: { type: "cylinder", radius: sprocket, height: build.plate },
      },
      ...([1, -1] as const).map((sign) => ({
        // The run the crank pulls, above, and the one that comes back below.
        id: sign > 0 ? "chain-upper" : "chain-lower",
        color: steel.color,
        drawn: true as const,
        shape: {
          type: "strut" as const,
          radius: build.link,
          from: { part: null, offset: { x, y: sum<Dimension>(height, sign * ring) } },
          to: {
            part: "axle-rear",
            axes: "model" as const,
            offset: { x, y: sign * sprocket },
          },
        },
      })),
      ...(
        [
          ["chain-front", ring, 180],
          ["chain-rear", sprocket, 0],
        ] as const
      ).map(([id, radius, from]) => ({
        id,
        color: steel.color,
        drawn: true as const,
        shape: {
          type: "torus" as const,
          radius,
          tube: build.link,
          arc: { from, to: from + 180 },
        },
      })),
    ],
    connections: [
      { parent: front, child: { part: "chainring" } },
      { parent: front, child: { part: "chain-front" } },
      { parent: back, child: { part: "sprocket" } },
      { parent: back, child: { part: "chain-rear" } },
    ],
    repeats: [
      {
        parts: ["chainring-arm"],
        at: { part: "chainring" },
        course: { type: "circle" },
        count: build.arms,
      },
    ],
    driving: [
      "chainring",
      ...Array.from({ length: build.arms }, (_, k) => `chainring-arm-${k}`),
    ],
    driven: ["sprocket"],
  };
}
type Dimension = AutoMovieArchetypeBicycle.Dimension;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
