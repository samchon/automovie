import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { AXLE } from "./AXLE";

/**
 * The chainring on the crank, the sprocket on the rear wheel and the chain over
 * both, on the bicycle's right.
 *
 * The chain is one closed row of links round the two wheels, and the `crank` moves
 * each of them on by one place for each tooth of the chainring.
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
  fits: Node<IAutoMovieModelFit>[];
  connections: Node<IAutoMovieModelConnection>[];
  repeats: Node<IAutoMovieModelRepeat>[];
  /** What the crank carries. */
  driving: string[];
  /** What the rear wheel carries. */
  driven: string[];
} {
  if (gear === undefined)
    return { parts: [], fits: [], connections: [], repeats: [], driving: [], driven: [] };
  const ring: number = (gear.chainring * build.pitch) / (2 * Math.PI);
  const sprocket: number = (gear.sprocket * build.pitch) / (2 * Math.PI);
  const x = scaled<Dimension>(-1, quantity<Dimension>("chainLine"));
  const height = quantity<Dimension>("bottomBracket");
  const steel = { color, density: MATERIAL_DENSITIES.steel };
  const front = { part: null, offset: { x, y: height }, ...AXLE };
  const back = { part: "axle-rear", offset: { x }, ...AXLE };
  // How far either straight run leans from the line between the axles, degrees, and
  // its length between the places where it touches the two wheels.
  const between = quantity<Dimension>("chainstay");
  const lean = {
    function: "asin" as const,
    // One wheel's radius less the other's, of the way between the axles.
    of: difference<Dimension>(
      { operator: "/", left: sum<Dimension>(between, ring - sprocket), right: between },
      1,
    ),
  };
  const run = {
    length: {
      operator: "*" as const,
      left: between,
      right: { function: "cos" as const, of: lean },
    },
  };
  // Half of the way round the sprocket.
  const behind = { radius: sprocket, turn: difference<Dimension>(90, lean) };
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
      {
        // Seen from its side, along Y from pin to pin.
        id: "chain-link",
        color: steel.color,
        drawn: true,
        shape: {
          type: "extrusion",
          outer: ([1, -1] as const).flatMap((sign) => [
            {
              center: { x: 0, y: (sign * build.pitch) / 2 },
              radii: { x: build.link, y: build.link },
              from: sign > 0 ? 0 : 180,
              to: sign > 0 ? 180 : 360,
              segments: 6,
            },
            { x: -sign * build.waist * build.link, y: 0 },
          ]),
          depth: build.width,
        },
      },
    ],
    // The links lie over each other and over the teeth of both wheels. The ring's arms
    // start in the crank's axle and end in the ring, and the sprocket sits on its axle.
    fits: [
      { parts: ["chain-link", "chainring", "sprocket"], depth: build.link },
      { parts: ["chainring", "chainring-arm"], depth: build.link },
      { parts: ["axle-rear", "sprocket"], depth: build.plate / 2 },
    ],
    connections: [
      { parent: front, child: { part: "chainring" } },
      { parent: back, child: { part: "sprocket" } },
      {
        parent: {
          part: null,
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        child: { part: "chain-link" },
      },
    ],
    repeats: [
      {
        parts: ["chainring-arm"],
        at: { part: "chainring" },
        course: { type: "circle" },
        count: build.arms,
      },
      {
        parts: ["chain-link"],
        // From the rearmost place of the sprocket up and over it, forward to the ring.
        at: {
          part: "axle-rear",
          axes: "model",
          offset: { x },
          facing: {
            out: { x: 1, y: 0, z: 0 },
            along: { to: { part: null, offset: { x, y: height } } },
          },
          reach: { x: -sprocket },
        },
        course: {
          type: "path",
          closed: true,
          link: build.pitch,
          pieces: [
            behind,
            run,
            { radius: ring, turn: sum<Dimension>(180, scaled<Dimension>(2, lean)) },
            run,
            behind,
          ],
        },
        // Equal steps over the whole way round, by a hair closer than their pitch.
        spacing: { most: build.pitch },
        travels: { id: "chain", by: { of: "crank" }, step: 360 / gear.chainring },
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
