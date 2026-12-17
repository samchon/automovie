import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypePourVessel } from "../../props/container/AutoMovieArchetypePourVessel";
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

/** The spout's two shoulders as a share of its tip. */
const SHOULDER: number = 0.45;

/** Outline directions of sixteen facets, from `+Z` toward `+X`, degrees. */
const FACETS: readonly number[] = [
  0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5, 180, 202.5, 225, 247.5, 270, 292.5,
  315, 337.5,
];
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
  const rim: number = diameter / 2;
  const base: number = rim * BASE;
  const spout: number = rim * form.spout;
  const back: number = -(rim + opening + bar);
  const rise: number = loop / 2 + bar;
  return {
    id,
    name: form.name,
    dimensions,
    parts: [
      {
        id: "floor",
        shape: {
          type: "loft",
          outer: [outline(base, 0, 0), outline(base, 0, floor)],
        },
        color,
      },
      {
        id: "wall",
        shape: {
          type: "loft",
          closed: true,
          outer: [outline(base, 0, 0), outline(rim, spout, height - floor)],
          inner: [
            outline(base - wall, 0, 0),
            outline(rim - wall, spout, height - floor),
          ],
        },
        color,
      },
      ...MOUNTS.map((mount): IAutoMovieModelElement => {
        const y: number = height / 2 + mount.side * rise;
        // The stub starts midway through the tapering wall.
        const radius: number =
          base + ((rim - base) * (y - floor)) / (height - floor);
        return {
          id: `handle-${mount.id}`,
          shape: {
            type: "strut",
            radius: bar,
            from: { part: null, offset: { y, z: wall / 2 - radius } },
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
          from: { part: null, offset: { y: height / 2 - rise, z: back } },
          to: { part: null, offset: { y: height / 2 + rise, z: back } },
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
        aperture: 2 * bar,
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
          offset: { y: height, z: kind === "pitcher" ? rim + spout : rim - wall },
        },
      },
    ],
    physics: { mass, material: "ceramic" },
  };
}

/** A round section, drawn out to a spout at its `+Z` point. */
function outline(
  radius: number,
  spout: number,
  y: number,
): readonly IAutoMovieVector3[] {
  return FACETS.map((degrees, facet) => {
    const out: number =
      radius +
      (facet === 0
        ? spout
        : facet === 1 || facet === FACETS.length - 1
          ? spout * SHOULDER
          : 0);
    const angle: number = (degrees * Math.PI) / 180;
    return { x: Math.sin(angle) * out, y, z: Math.cos(angle) * out };
  });
}
