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
import { pitchRadius } from "./pitchRadius";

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
  const ring = pitchRadius(gear.chainring, build.pitch);
  const sprocket = pitchRadius(gear.sprocket, build.pitch);
  const x = scaled<Dimension>(-1, quantity<Dimension>("chainLine"));
  const height = quantity<Dimension>("bottomBracket");
  const steel = { color, density: MATERIAL_DENSITIES.steel };
  const front = { part: null, offset: { x, y: height }, ...AXLE };
  const back = { part: "axle-rear", offset: { x }, ...AXLE };
  const lean = quantity<Dimension>("chainLean");
  const run = { length: quantity<Dimension>("chainRun") };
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
            y: scaled<Dimension>(share, build.plate),
            outer: ring,
            inner: scaled<Dimension>(build.ring, ring),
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
          to: { part: null, offset: { x: scaled<Dimension>(build.reach, ring) } },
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
              center: { x: 0, y: scaled<Dimension>(scaled<never>(0.5, sign), build.pitch) },
              radii: { x: build.link, y: build.link },
              from: sign > 0 ? 0 : 180,
              to: sign > 0 ? 180 : 360,
              segments: 6,
            },
            { x: scaled<Dimension>(-sign, scaled<Dimension>(build.waist, build.link)), y: 0 },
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
      { parts: ["axle-rear", "sprocket"], depth: scaled<Dimension>(0.5, build.plate) },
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
          reach: { x: scaled<Dimension>(-1, sprocket) },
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
        travels: { id: "chain", by: { of: "crank" }, step: { operator: "/", left: 360, right: gear.chainring } },
      },
    ],
    driving: ["chainring", "chainring-arm"],
    driven: ["sprocket"],
  };
}
type Dimension = AutoMovieArchetypeBicycle.Dimension;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
