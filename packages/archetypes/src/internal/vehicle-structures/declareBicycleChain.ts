import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieVehicle,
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
 * @param gear The gear the chain lies on; none leaves the drive out.
 * @todo The compiler has no chain that runs round two wheels as they turn. The
 *   chain is drawn where it lies and does not travel along itself.
 */
export function declareBicycleChain(gear: IAutoMovieVehicle.IGear | undefined): {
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
  const ring: number = (gear.chainring * PITCH) / (2 * Math.PI);
  const sprocket: number = (gear.sprocket * PITCH) / (2 * Math.PI);
  const x = scaled<Dimension>(-1, quantity<Dimension>("chainLine"));
  const height = quantity<Dimension>("bottomBracket");
  const steel = { color: "#6d7176", density: MATERIAL_DENSITIES.steel };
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
            y: share * PLATE,
            outer: ring,
            inner: 0.8 * ring,
          })),
        },
      },
      {
        // In the frame of its own copy, from the crank's axle out to the ring.
        id: "chainring-arm",
        ...steel,
        shape: {
          type: "strut",
          radius: LINK,
          from: { part: null },
          to: { part: null, offset: { x: 0.85 * ring } },
        },
      },
      {
        id: "sprocket",
        ...steel,
        shape: { type: "cylinder", radius: sprocket, height: PLATE },
      },
      ...([1, -1] as const).map((sign) => ({
        // The run the crank pulls, above, and the one that comes back below.
        id: sign > 0 ? "chain-upper" : "chain-lower",
        color: steel.color,
        drawn: true as const,
        shape: {
          type: "strut" as const,
          radius: LINK,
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
          tube: LINK,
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
        count: ARMS,
      },
    ],
    driving: [
      "chainring",
      ...Array.from({ length: ARMS }, (_, k) => `chainring-arm-${k}`),
    ],
    driven: ["sprocket"],
  };
}
type Dimension = AutoMovieArchetypeBicycle.Dimension;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

/**
 * Authored pitch of the chain, half an inch, metres. A wheel of so many teeth has
 * about that many pitches round it.
 */
const PITCH: number = 0.0127;

/** Authored thickness of a chainring and a sprocket, metres. */
const PLATE: number = 0.003;

/** Authored half height of the chain's links, metres. */
const LINK: number = 0.004;

/** Arms that hold a chainring to its crank. */
const ARMS: number = 5;
