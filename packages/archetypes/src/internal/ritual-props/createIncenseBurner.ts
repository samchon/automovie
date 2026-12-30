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
import { RITUAL_PROPS_BUILDS } from "./RITUAL_PROPS_BUILDS";
import { RITUAL_PROPS_COLORS } from "./RITUAL_PROPS_COLORS";
import { RITUAL_PROPS_OPTIONS } from "./RITUAL_PROPS_OPTIONS";
import { RITUAL_PROPS_UNITS } from "./RITUAL_PROPS_UNITS";

/** A bronze bowl on three feet, filled with ash where a stick is planted. */
export function createIncenseBurner(
  params: AutoMovieArchetypeRitualProps.IIncenseBurnerParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, colors, build: made, ...fixed } = params;
  const build = { ...RITUAL_PROPS_BUILDS.incenseBurner, ...made };
  const painted = { ...RITUAL_PROPS_COLORS, ...colors };
  /** The floor's radius as a share of the widest radius. */
  const floorShare = build.body[0]!.radius;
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
    sum(scaled(difference<never>(1, up), ashTop), scaled(up, top));

  const foot = (name: string): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: {
      type: "cylinder",
      radius: scaled(0.5, footDiameter),
      height: footHeight,
    },
    color: painted.bowl,
  });
  const stand = (
    name: string,
    turn: number,
  ): Node<IAutoMovieModelConnection> => ({
    parent: {
      part: "floor",
      align: { y: "min" },
      turn: { y: turn },
      reach: { x: scaled(scaled<never>(0.5, build.feet), diameter) },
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
      choices: {
        kind: { value: "incenseBurner", options: RITUAL_PROPS_OPTIONS },
      },
      constraints: [
        {
          terms: { diameter: floorShare, wallThickness: -2 },
          minimum: 0,
          reason: "The wall leaves room for ash above the floor.",
        },
        {
          terms: { height: 1, floorThickness: -1, ashDepth: -1 },
          minimum: 0,
          reason: "The ash stays inside the bowl.",
        },
        {
          terms: { diameter: difference<never>(floorShare, build.feet), footDiameter: -1 },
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
          stations: [
            { y: footHeight, outer: scaled(floorShare, radius) },
            { y: floorTop, outer: scaled(floorShare, radius) },
          ],
        },
        color: painted.bowl,
      },
      {
        id: "wall",
        shape: {
          type: "tube",
          stations: [
            ...build.body.map((row) => ({
              y: inAsh(row.at),
              outer: scaled(row.radius, radius),
              inner: inner(row.radius),
            })),
            ...build.mouth.map((row) => ({
              y: toRim(row.at),
              outer: scaled(row.radius, radius),
              inner: inner(row.radius),
            })),
          ],
        },
        color: painted.bowl,
      },
      {
        id: "ash",
        shape: {
          type: "tube",
          stations: build.body.map((row) => ({
            y: inAsh(row.at),
            outer: inner(row.radius),
          })),
        },
        color: painted.ash,
        density: build.ash,
      },
      foot("footA"),
      foot("footB"),
      foot("footC"),
    ],
    connections: [stand("footA", 0), stand("footB", 120), stand("footC", 240)],
    sites: touching([
      {
        id: "ashMount",
        at: { part: "ash", align: { y: "max" } },
        depth: ash,
      },
    ]),
    stands: true,
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
type Affordance = AutoMovieArchetypeRitualProps.Affordance;
type Dimension = AutoMovieArchetypeRitualProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;
