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
  { id: "latchLeft", tab: "tabLeft", side: 1 },
  { id: "latchRight", tab: "tabRight", side: -1 },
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
): Required<
  Pick<Model, "parts" | "connections" | "joints" | "sites" | "rig">
> & {
  /** The keepers, which the lid carries. */
  keepers: readonly string[];
} {
  const { latch, corner, fittingColor } = build;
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
          fittingColor,
        ),
        boxPart<Dimension>(
          `${id}-base`,
          latch.width,
          0.2 * latch.height,
          latch.thickness,
          fittingColor,
        ),
        boxPart<Dimension>(
          `${id}-keeper`,
          0.6 * latch.width,
          wall,
          latch.thickness,
          fittingColor,
        ),
      ]),
      ...CORNERS.flatMap(({ id }) => [
        boxPart<Dimension>(
          `corner-${id}-face`,
          corner.leg,
          strip,
          corner.thickness,
          fittingColor,
        ),
        boxPart<Dimension>(
          `corner-${id}-side`,
          corner.thickness,
          strip,
          corner.leg + corner.thickness,
          fittingColor,
        ),
      ]),
    ],
    connections: [
      ...LATCHES.flatMap(({ id, side }) => {
        const x = scaled<Dimension>((side * latch.apart) / 2, width);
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
          { x: scaled(x / 2, width), y: wall, z: scaled(z / 2, depth) },
          {
            x: x === 1 ? "max" : "min",
            y: "min",
            z: z === 1 ? "min" : "max",
          },
        ),
        placeAt<Dimension>(
          `corner-${id}-side`,
          {
            x: scaled(x / 2, width),
            y: wall,
            z: sum(scaled(z / 2, depth), z * corner.thickness),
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
          x: scaled<Dimension>((side * latch.apart) / 2, width),
          y: foot,
          z: sum<Dimension>(front, latch.thickness),
        },
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      carries: [id],
      rides: null,
      travel: latch.turn,
    })),
    sites: LATCHES.map(({ id, tab }) => ({
      id: tab,
      kind: "handle",
      symmetry: "none",
      at: {
        part: id,
        align: { y: "max" },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "precision",
      aperture: latch.thickness,
      length: latch.width,
    })),
    keepers: LATCHES.map(({ id }) => `${id}-keeper`),
    rig: {
      couplings: LATCHES.map(({ id }) =>
        shutUntil<Dimension>("hinge", id, latch.release * latch.turn),
      ),
    },
  };
}
