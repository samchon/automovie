import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRoundSection,
} from "@automovie/interface";

import type { AutoMovieArchetypePourVessel } from "../../models/props/container/AutoMovieArchetypePourVessel";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { contentsOf } from "../vessel-contents/contentsOf";
import { streamOf } from "../vessel-contents/streamOf";
import { POUR_VESSEL_BUILDS } from "./POUR_VESSEL_BUILDS";
import { POUR_VESSEL_COLORS } from "./POUR_VESSEL_COLORS";
import { POUR_VESSEL_MODELS } from "./POUR_VESSEL_MODELS";
import { POUR_VESSEL_UNITS } from "./POUR_VESSEL_UNITS";

type Dimension = AutoMovieArchetypePourVessel.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const NAMES: Readonly<Record<AutoMovieArchetypePourVessel.Kind, string>> = {
  cup: "serving cup",
  pitcher: "pouring pitcher",
};

/** The wall's flat sides. */
const FACETS: number = 16;

const MOUNTS = [
  { id: "low", side: -1 },
  { id: "high", side: 1 },
] as const;

const dim = quantity<Dimension>;

/**
 * An open ceramic cup or spouted pitcher with a loop handle at its back, empty or
 * with what stands in it and runs out over its lip.
 */
export function createPourVesselArchetype(
  params: AutoMovieArchetypePourVessel.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePourVessel.Affordance,
  Dimension
> {
  const { kind } = params;
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.height !== undefined) fixed.height = params.height;
  if (params.diameter !== undefined) fixed.diameter = params.diameter;
  if (params.mass !== undefined) fixed.mass = params.mass;

  const name: string = NAMES[kind];
  const build = { ...POUR_VESSEL_BUILDS[kind], ...params.build };
  const { wall, floor, bar, loop, opening } = build;
  const { vessel: color } = { ...POUR_VESSEL_COLORS[kind], ...params.colors };
  // The tip at `+Z` and a shoulder on either side of it, degrees from `+X`.
  const profile = [
    { angle: 67.5, share: build.spout.shoulder },
    { angle: 90, share: 1 },
    { angle: 112.5, share: build.spout.shoulder },
  ];
  const height: Quantity = dim("height");
  const rim: Quantity = scaled(0.5, dim("diameter"));
  const base: Quantity = scaled(build.base, rim);
  const spout: Quantity = scaled(build.spout.reach, rim);
  const back: Quantity = difference(scaled(-1, rim), sum<never>(opening, bar));
  const rise = sum<never>(scaled<never>(0.5, loop), bar);
  const middle: Quantity = scaled(0.5, height);
  const lipped: Quantity = difference(height, floor);
  const inside: Quantity = difference(rim, wall);

  // A vessel's size and mass belong together, so a seed draws a read vessel
  // whole, among those that a stated measurement leaves.
  const sized = (of: AutoMovieArchetypePourVessel.Kind) => ({
    sizes: specimenChoice<Dimension>(
      params.sizes,
      {},
      POUR_VESSEL_UNITS,
      undefined,
      {
        choices: {
          model: { value: params.model, options: POUR_VESSEL_MODELS[of] },
        },
        fixes: ["height", "diameter", "mass"],
      },
    ),
  });
  const foot = (
    radius: Quantity,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelRoundSection, Dimension> => ({
    y: 0,
    radius,
    segments: FACETS,
  });
  const lip = (
    radius: Quantity,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelRoundSection, Dimension> => ({
    y: lipped,
    radius,
    segments: FACETS,
    at: profile.map(({ angle, share }) => ({
      angle,
      radius: sum(radius, scaled(share, spout)),
    })),
  });

  const over = {
    y: height,
    // Without a spout it pours over the inside of its rim.
    z: sum<Dimension>(inside, scaled<Dimension>(
      { operator: ">", left: build.spout.reach, right: 0 },
      sum<Dimension>(wall, spout),
    )),
  };
  // The hollow between the floor and the rim, with the hollow of the spout.
  const hollow = [foot(difference(base, wall)), lip(inside)];
  const held = params.contents;
  const contents =
    held === undefined
      ? undefined
      : contentsOf<Dimension>({
          id: "contents",
          shape: { type: "loft", outer: hollow },
          color: held.color,
          on: { part: "floor", align: { y: "max" } },
          share: held.share,
          density: held.density,
        });
  const stream =
    held?.stream === undefined
      ? undefined
      : streamOf<Dimension>({
          ...held.stream,
          id: "stream",
          color: held.color,
          at: { part: null, offset: over, turn: { x: 90 } },
        });

  return {
    type: "model",
    location: params.location,
    id: params.id ?? name,
    name,
    draw: {
      family: "pourVessel",
      units: POUR_VESSEL_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: kind,
          options: {
            cup: { choices: sized("cup") },
            pitcher: { choices: sized("pitcher") },
          },
        },
      },
    },
    parts: [
      {
        id: "floor",
        shape: {
          type: "loft",
          outer: [foot(base), { ...foot(base), y: floor }],
        },
        color,
      },
      {
        id: "wall",
        shape: {
          type: "loft",
          closed: true,
          outer: [foot(base), lip(rim)],
          inner: hollow,
        },
        color,
      },
      ...MOUNTS.map(
        (
          mount,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => {
          const y: Quantity = sum(middle, scaled<never>(mount.side, rise));
          return {
            id: `handle-${mount.id}`,
            shape: {
              type: "strut",
              radius: bar,
              // Midway through the tapering wall at the stub's height.
              from: {
                part: "wall",
                cast: {
                  from: { part: "wall", offset: { y: difference(y, floor) } },
                  toward: { x: 0, y: 0, z: -1 },
                  stop: "exit",
                },
                axes: "model",
                offset: { z: scaled<never>(0.5, wall) },
              },
              to: { part: null, offset: { y, z: back } },
            },
            color,
          };
        },
      ),
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: bar,
          round: true,
          from: {
            part: null,
            offset: { y: difference(middle, rise), z: back },
          },
          to: { part: null, offset: { y: sum(middle, rise), z: back } },
        },
        color,
      },
      ...(contents?.parts ?? []),
      ...(stream?.parts ?? []),
    ],
    // The handle's stubs start in the wall and end in its axis.
    fits: [
      { parts: ["handle", ...MOUNTS.map(({ id }) => `handle-${id}`)], depth: bar },
      { parts: ["wall", ...MOUNTS.map(({ id }) => `handle-${id}`)], depth: scaled<never>(0.5, wall) },
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      { parent: { part: "floor", align: { y: "max" } }, child: { part: "wall" } },
      ...(contents?.connections ?? []),
      ...(stream?.connections ?? []),
    ],
    ...(contents === undefined
      ? {}
      : {
          outputs: [...contents.outputs, ...(stream?.outputs ?? [])],
          rig: {
            channels: [
              ...(contents.rig.channels ?? []),
              ...(stream?.channels ?? []),
            ],
          },
        }),
    // The loop of a low vessel may not reach the table.
    relations: [{ type: "above", things: ["handle"] }],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: scaled<never>(2, bar),
        length: loop,
      },
      {
        id: "mouth",
        at: { part: null, offset: { y: height } },
      },
      {
        id: "lip",
        at: { part: null, offset: over },
      },
    ]),
    physics: { mass: dim("mass"), material: "ceramic" },
  };
}
