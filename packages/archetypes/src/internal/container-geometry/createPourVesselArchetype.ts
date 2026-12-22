import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRoundSection,
} from "@automovie/interface";

import type { AutoMovieArchetypePourVessel } from "../../models/props/container/AutoMovieArchetypePourVessel";
import { POUR_VESSEL_BANDS } from "./POUR_VESSEL_BANDS";
import { POUR_VESSEL_UNITS } from "./POUR_VESSEL_UNITS";

type Dimension = AutoMovieArchetypePourVessel.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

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

const dim = (
  dimension: Dimension,
): IAutoMovieModelDeclaration.IQuantity<Dimension> => ({ dimension });

const scaled = (
  value: Quantity,
  factor: number,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
  operator: "*",
  left: value,
  right: factor,
});

const added = (
  left: Quantity,
  right: Quantity,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
  operator: "+",
  left,
  right,
});

const subtracted = (
  left: Quantity,
  right: Quantity,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
  operator: "-",
  left,
  right,
});

/** An open ceramic cup or spouted pitcher with a loop handle at its back. */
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

  const form: IPourVesselForm = FORMS[kind];
  const { color, wall, floor, bar, loop, opening } = form;
  const height: Quantity = dim("height");
  const rim: Quantity = scaled(dim("diameter"), 0.5);
  const base: Quantity = scaled(rim, BASE);
  const spout: Quantity = scaled(rim, form.spout);
  const back: Quantity = subtracted(scaled(rim, -1), opening + bar);
  const rise: number = loop * 0.5 + bar;
  const middle: Quantity = scaled(height, 0.5);
  const lipped: Quantity = subtracted(height, floor);
  const inside: Quantity = subtracted(rim, wall);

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
    at: SPOUT.map(({ angle, share }) => ({
      angle,
      radius: added(radius, scaled(spout, share)),
    })),
  });

  return {
    type: "model",
    location: params.location,
    id: params.id ?? form.name,
    name: form.name,
    draw: {
      family: "pourVessel",
      units: POUR_VESSEL_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: kind,
          options: {
            cup: { bands: POUR_VESSEL_BANDS.cup },
            pitcher: { bands: POUR_VESSEL_BANDS.pitcher },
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
          inner: [foot(subtracted(base, wall)), lip(inside)],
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
          const y: Quantity = added(middle, mount.side * rise);
          return {
            id: `handle-${mount.id}`,
            shape: {
              type: "strut",
              radius: bar,
              // Midway through the tapering wall at the stub's height.
              from: {
                part: "wall",
                cast: {
                  from: { part: "wall", offset: { y: subtracted(y, floor) } },
                  toward: { x: 0, y: 0, z: -1 },
                  stop: "exit",
                },
                axes: "model",
                offset: { z: wall * 0.5 },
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
            offset: { y: subtracted(middle, rise), z: back },
          },
          to: { part: null, offset: { y: added(middle, rise), z: back } },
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
        aperture: bar * 2,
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
            z: kind === "pitcher" ? added(rim, spout) : inside,
          },
        },
      },
    ],
    physics: { mass: dim("mass"), material: "ceramic" },
  };
}
