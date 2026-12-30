import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLiddedCase } from "../../models/props/container/AutoMovieArchetypeLiddedCase";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { shutUntil } from "../rig-ties/shutUntil";

type Dimension = AutoMovieArchetypeLiddedCase.Dimension;
type Model = IAutoMovieModelDeclaration<
  AutoMovieArchetypeLiddedCase.Affordance,
  Dimension
>;

const LATCHES = [
  { id: "leftLatch", grip: "leftLatchGrip", side: 1 },
  { id: "rightLatch", grip: "rightLatchGrip", side: -1 },
] as const;
const CORNERS = [
  { id: "front-left", x: 1, z: 1 },
  { id: "front-right", x: -1, z: 1 },
  { id: "rear-left", x: 1, z: -1 },
  { id: "rear-right", x: -1, z: -1 },
] as const;

/**
 * Two latches at the front, each a plate that turns down off a keeper on the
 * lid, and an angle strip along each upright edge of the case. Each latch holds
 * the shut lid until it is turned down.
 */
export function declareCaseFittings(
  build: AutoMovieArchetypeLiddedCase.IBuild,
  color: string,
): Required<
  Pick<Model, "parts" | "connections" | "joints" | "sites" | "rig">
> & {
  /** The keepers, which the lid carries. */
  keepers: readonly string[];
} {
  const { latch, corner } = build;
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const wall = quantity<Dimension>("wall");
  const front = scaled<Dimension>(0.5, depth);
  const foot = difference<Dimension>(height, latch.height);
  // A strip ends a little below the board the lid turns over.
  const strip = difference<Dimension>(
    height,
    sum(scaled<Dimension>(2, wall), corner.thickness),
  );
  return {
    parts: [
      ...LATCHES.flatMap(({ id }) => [
        boxPart<Dimension>(
          id,
          latch.width,
          latch.height,
          latch.thickness,
          color,
        ),
        boxPart<Dimension>(
          `${id}-base`,
          latch.width,
          scaled<never>(latch.base, latch.height),
          latch.thickness,
          color,
        ),
        boxPart<Dimension>(
          `${id}-keeper`,
          scaled<never>(latch.keeper, latch.width),
          wall,
          latch.thickness,
          color,
        ),
      ]),
      ...CORNERS.flatMap(({ id }) => [
        boxPart<Dimension>(
          `corner-${id}-face`,
          corner.leg,
          strip,
          corner.thickness,
          color,
        ),
        boxPart<Dimension>(
          `corner-${id}-side`,
          corner.thickness,
          strip,
          sum<never>(corner.leg, corner.thickness),
          color,
        ),
      ]),
    ],
    connections: [
      ...LATCHES.flatMap(({ id, side }) => {
        const x = scaled<Dimension>(scaled<never>(0.5, scaled<never>(side, latch.apart)), width);
        return [
          placeAt<Dimension>(
            id,
            { x, y: height, z: sum(front, latch.thickness) },
            { y: "max", z: "min" },
          ),
          placeAt<Dimension>(
            `${id}-base`,
            { x, y: foot, z: front },
            { y: "min", z: "min" },
          ),
          placeAt<Dimension>(
            `${id}-keeper`,
            { x, y: height, z: front },
            { y: "max", z: "min" },
          ),
        ];
      }),
      ...CORNERS.flatMap(({ id, x, z }) => [
        placeAt<Dimension>(
          `corner-${id}-face`,
          { x: scaled(scaled<never>(0.5, x), width), y: wall, z: scaled(scaled<never>(0.5, z), depth) },
          {
            x: x === 1 ? "max" : "min",
            y: "min",
            z: z === 1 ? "min" : "max",
          },
        ),
        placeAt<Dimension>(
          `corner-${id}-side`,
          {
            x: scaled(scaled<never>(0.5, x), width),
            y: wall,
            z: sum(scaled(scaled<never>(0.5, z), depth), scaled<never>(z, corner.thickness)),
          },
          {
            x: x === 1 ? "min" : "max",
            y: "min",
            z: z === 1 ? "max" : "min",
          },
        ),
      ]),
    ],
    joints: LATCHES.map(({ id, side }) => ({
      id,
      kind: "hinge",
      at: {
        part: null,
        offset: {
          x: scaled<Dimension>(scaled<never>(0.5, scaled<never>(side, latch.apart)), width),
          y: foot,
          z: sum<Dimension>(front, latch.thickness),
        },
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      carries: [id],
      rides: null,
      travel: latch.turn,
    })),
    sites: LATCHES.map(({ id, grip }) => ({
      id: grip,
      symmetry: "none",
      at: {
        part: id,
        align: { y: "max" },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      aperture: latch.thickness,
      length: latch.width,
    })),
    keepers: LATCHES.map(({ id }) => `${id}-keeper`),
    rig: {
      couplings: LATCHES.map(({ id }) =>
        shutUntil<Dimension>("lid", id, scaled<never>(latch.release, latch.turn)),
      ),
    },
  };
}
