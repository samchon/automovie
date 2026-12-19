import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelRoundSection,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypePourVessel } from "../../models/props/container/AutoMovieArchetypePourVessel";
import { POUR_VESSEL_BANDS } from "./POUR_VESSEL_BANDS";
import { POUR_VESSEL_UNITS } from "./POUR_VESSEL_UNITS";

/** One kind's authored walls, loop and spout, metres. */
interface IPourVesselForm {
  name: string;
  color: string;
  wall: number;
  floor: number;

  /** Radius of the handle bar, the clear height of its loop and its reach. */
  bar: number;
  loop: number;
  opening: number;

  /** How far the spout's tip stands out of the rim, as a share of its radius. */
  spout: number;
}

const FORMS: Readonly<
  Record<AutoMovieArchetypePourVessel.Kind, IPourVesselForm>
> = {
  cup: {
    name: "serving cup",
    color: "#ece2c9",
    wall: 0.0045,
    floor: 0.005,
    bar: 0.004,
    loop: 0.034,
    opening: 0.026,
    spout: 0,
  },
  pitcher: {
    name: "pouring pitcher",
    color: "#7ca396",
    wall: 0.006,
    floor: 0.009,
    bar: 0.006,
    loop: 0.066,
    opening: 0.03,
    spout: 0.32,
  },
};

/** The base's radius as a share of the rim's. */
const BASE: number = 0.9;

/** The wall's flat sides. */
const FACETS: number = 16;

/**
 * The spout at `+Z`, degrees from `+X`: its tip and the two shoulders beside it,
 * as shares of its reach.
 */
const SPOUT = [
  { angle: 67.5, share: 0.45 },
  { angle: 90, share: 1 },
  { angle: 112.5, share: 0.45 },
] as const;
const MOUNTS = [
  { id: "low", side: -1 },
  { id: "high", side: 1 },
] as const;

/** An open ceramic cup or spouted pitcher with a loop handle at its back. */
export function createPourVesselArchetype(
  params: AutoMovieArchetypePourVessel.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePourVessel.Affordance,
  AutoMovieArchetypePourVessel.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypePourVessel.Dimension,
    { kind: AutoMovieArchetypePourVessel.Kind }
  >({
    family: "pourVessel",
    units: POUR_VESSEL_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          cup: { bands: POUR_VESSEL_BANDS.cup },
          pitcher: { bands: POUR_VESSEL_BANDS.pitcher },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declarePourVessel(dimensions.value, params.id),
  );
}

function declarePourVessel(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypePourVessel.Dimension,
    { kind: AutoMovieArchetypePourVessel.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePourVessel.Affordance,
  AutoMovieArchetypePourVessel.Dimension
> {
  const { kind } = dimensions.choices;
  const { height, diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypePourVessel.Dimension, number>
  >;
  const form: IPourVesselForm = FORMS[kind];
  const { color, wall, floor, bar, loop, opening } = form;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
    values: Parameters<typeof AutoMovieCoreModelCompiler.derive>[1],
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const scaled = (value: number, factor: number): number =>
    law([{ factor, powers: { value: 1 } }], { value });
  const summed = (value: number, other: number, factor: number = 1): number =>
    law(
      [
        { factor: 1, powers: { value: 1 } },
        { factor, powers: { other: 1 } },
      ],
      { value, other },
    );
  const rim: number = scaled(diameter, 0.5);
  const base: number = scaled(rim, BASE);
  const spout: number = scaled(rim, form.spout);
  const back: number = law(
    [
      { factor: -1, powers: { rim: 1 } },
      { factor: -opening },
      { factor: -bar },
    ],
    { rim },
  );
  const rise: number = summed(scaled(loop, 0.5), bar);
  const middle: number = scaled(height, 0.5);
  const lipped: number = summed(height, floor, -1);
  const inside: number = summed(rim, wall, -1);
  const foot = (radius: number): IAutoMovieModelRoundSection => ({
    y: 0,
    radius,
    segments: FACETS,
  });
  const lip = (radius: number): IAutoMovieModelRoundSection => ({
    y: lipped,
    radius,
    segments: FACETS,
    at: SPOUT.map(({ angle, share }) => ({
      angle,
      radius: summed(radius, spout, share),
    })),
  });
  return {
    id,
    name: form.name,
    dimensions,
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
          inner: [foot(summed(base, wall, -1)), lip(inside)],
        },
        color,
      },
      ...MOUNTS.map((mount): IAutoMovieModelElement => {
        const y: number = summed(middle, rise, mount.side);
        return {
          id: `handle-${mount.id}`,
          shape: {
            type: "strut",
            radius: bar,
            // Midway through the tapering wall at the stub's height.
            from: {
              part: "wall",
              cast: {
                from: { part: "wall", offset: { y: summed(y, floor, -1) } },
                toward: { x: 0, y: 0, z: -1 },
                stop: "exit",
              },
              axes: "model",
              offset: { z: scaled(wall, 0.5) },
            },
            to: { part: null, offset: { y, z: back } },
          },
          color,
        };
      }),
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: bar,
          round: true,
          from: {
            part: null,
            offset: { y: summed(middle, rise, -1), z: back },
          },
          to: { part: null, offset: { y: summed(middle, rise), z: back } },
        },
        color,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      { parent: { part: "floor", align: { y: "max" } }, child: { part: "wall" } },
    ],
    sites: [
      {
        id: "handle",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "hook",
        aperture: scaled(bar, 2),
        length: loop,
      },
      {
        id: "mouth",
        kind: "socket",
        direction: "along",
        at: { part: null, offset: { y: height } },
      },
      {
        id: "lip",
        kind: "ledge",
        direction: "along",
        at: {
          part: null,
          offset: {
            y: height,
            z: kind === "pitcher" ? summed(rim, spout) : inside,
          },
        },
      },
    ],
    physics: { mass, material: "ceramic" },
  };
}
