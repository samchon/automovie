import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { RITUAL_PROPS_BANDS } from "./RITUAL_PROPS_BANDS";
import { RITUAL_PROPS_OPTIONS } from "./RITUAL_PROPS_OPTIONS";
import { RITUAL_PROPS_UNITS } from "./RITUAL_PROPS_UNITS";

type Affordance = AutoMovieArchetypeRitualProps.Affordance;
type Dimension = AutoMovieArchetypeRitualProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

const BRONZE: string = "#8a6d3b";

/** The floor's radius as a share of the widest radius. */
const FLOOR: number = 0.72;

/** How far each foot stands from the axis, as a share of the diameter. */
const STANCE: number = 0.27;

/** The wall round the ash: shares of the ash's depth and the widest radius. */
const ROUND_ASH: readonly (readonly [up: number, out: number])[] = [
  [0, FLOOR],
  [0.35, 0.9],
  [0.7, 0.98],
  [1, 1],
];

/** The wall above the ash: shares of the way to the rim and of the radius. */
const ROUND_MOUTH: readonly (readonly [up: number, out: number])[] = [
  [0.5, 0.98],
  [1, 0.91],
];

/** The authored relative density of loose ash to bronze. */
const ASH_DENSITY: number = 0.07;

/** A bronze bowl on three feet, filled with ash where a stick is planted. */
export function createIncenseBurner(
  params: AutoMovieArchetypeRitualProps.IIncenseBurnerParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const diameter = { dimension: "diameter" } as const;
  const height = { dimension: "height" } as const;
  const wall = { dimension: "wallThickness" } as const;
  const floor = { dimension: "floorThickness" } as const;
  const ash = { dimension: "ashDepth" } as const;
  const footHeight = { dimension: "footHeight" } as const;
  const footDiameter = { dimension: "footDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = scaled(0.5, diameter);
  const floorTop = sum(footHeight, floor);
  const ashTop = sum(floorTop, ash);
  const top = sum(footHeight, height);
  const inner = (out: number): Value => difference(scaled(out, radius), wall);
  const inAsh = (up: number): Value => sum(floorTop, scaled(up, ash));
  const toRim = (up: number): Value =>
    sum(scaled(1 - up, ashTop), scaled(up, top));

  const foot = (name: string): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: {
      type: "cylinder",
      radius: scaled(0.5, footDiameter),
      height: footHeight,
    },
    color: BRONZE,
  });
  const stand = (
    name: string,
    turn: number,
  ): Node<IAutoMovieModelConnection> => ({
    parent: {
      part: "floor",
      align: { y: "min" },
      turn: { y: turn },
      reach: { x: scaled(STANCE, diameter) },
    },
    child: { part: name, align: { y: "max" } },
  });

  return {
    type: "model",
    location,
    id: id ?? "incenseBurner",
    name: "incense burner",
    draw: {
      family: "ritualProps",
      units: RITUAL_PROPS_UNITS,
      seed,
      fixed,
      bands: RITUAL_PROPS_BANDS.incenseBurner,
      choices: {
        kind: { value: "incenseBurner", options: RITUAL_PROPS_OPTIONS },
      },
      constraints: [
        {
          terms: { diameter: FLOOR, wallThickness: -2 },
          minimum: 0,
          reason: "The wall leaves room for ash above the floor.",
        },
        {
          terms: { height: 1, floorThickness: -1, ashDepth: -1 },
          minimum: 0,
          reason: "The ash stays inside the bowl.",
        },
        {
          terms: { diameter: FLOOR - 2 * STANCE, footDiameter: -1 },
          minimum: 0,
          reason: "The three feet stand under the floor.",
        },
      ],
    },
    parts: [
      {
        id: "floor",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: footHeight, outer: scaled(FLOOR, radius) },
            { y: floorTop, outer: scaled(FLOOR, radius) },
          ],
        },
        color: BRONZE,
      },
      {
        id: "wall",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            ...ROUND_ASH.map(([up, out]) => ({
              y: inAsh(up),
              outer: scaled(out, radius),
              inner: inner(out),
            })),
            ...ROUND_MOUTH.map(([up, out]) => ({
              y: toRim(up),
              outer: scaled(out, radius),
              inner: inner(out),
            })),
          ],
        },
        color: BRONZE,
      },
      {
        id: "ash",
        shape: {
          type: "tube",
          segments: 32,
          stations: ROUND_ASH.map(([up, out]) => ({
            y: inAsh(up),
            outer: inner(out),
          })),
        },
        color: "#b7b2a8",
        density: ASH_DENSITY,
      },
      foot("footA"),
      foot("footB"),
      foot("footC"),
    ],
    connections: [stand("footA", 0), stand("footB", 120), stand("footC", 240)],
    sites: touching([
      {
        id: "ashSocket",
        kind: "socket",
        direction: "along",
        at: { part: "ash", align: { y: "max" } },
        depth: ash,
      },
    ]),
    stands: true,
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
