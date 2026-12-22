import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { add, mul } from "../hobby-geometry/hobbyGeometry";
import { RITUAL_PROPS_BANDS } from "./RITUAL_PROPS_BANDS";
import { RITUAL_PROPS_OPTIONS } from "./RITUAL_PROPS_OPTIONS";
import { RITUAL_PROPS_UNITS } from "./RITUAL_PROPS_UNITS";

type Affordance = AutoMovieArchetypeRitualProps.Affordance;
type Dimension = AutoMovieArchetypeRitualProps.Dimension;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

const BRONZE: string = "#8a6d3b";

/** The floor's radius and the rim's radius as shares of the widest radius. */
const FOOT_RING: number = 0.85;
const LIP: number = 0.92;

/** A bronze bowl on three feet, filled with ash where a stick is planted. */
export function createIncenseBurner(
  params: AutoMovieArchetypeRitualProps.IIncenseBurnerParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const diameter = { dimension: "diameter" } as const;
  const height = { dimension: "height" } as const;
  const bore = { dimension: "bore" } as const;
  const floor = { dimension: "floorThickness" } as const;
  const ash = { dimension: "ashDepth" } as const;
  const footHeight = { dimension: "footHeight" } as const;
  const footDiameter = { dimension: "footDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = mul(0.5, diameter);
  const boreRadius = mul(0.5, bore);
  const floorTop = add(footHeight, floor);
  const top = add(footHeight, height);

  const foot = (name: string): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: {
      type: "cylinder",
      radius: mul(0.5, footDiameter),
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
      reach: { x: mul(0.3, diameter) },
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
          terms: { diameter: FOOT_RING, bore: -1 },
          minimum: 0,
          reason: "The bowl keeps a wall round its bore.",
        },
        {
          terms: { height: 1, floorThickness: -1, ashDepth: -1 },
          minimum: 0,
          reason: "The ash stays inside the bowl.",
        },
        {
          terms: { diameter: 0.4, footDiameter: -1 },
          minimum: 0,
          reason: "The three feet stand apart under the floor.",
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
            { y: footHeight, outer: mul(FOOT_RING, radius) },
            { y: floorTop, outer: mul(FOOT_RING, radius) },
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
            {
              y: floorTop,
              outer: mul(FOOT_RING, radius),
              inner: boreRadius,
            },
            {
              y: add(footHeight, mul(0.55, height)),
              outer: radius,
              inner: boreRadius,
            },
            { y: top, outer: mul(LIP, radius), inner: boreRadius },
          ],
        },
        color: BRONZE,
      },
      {
        id: "ash",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: floorTop, outer: boreRadius },
            { y: add(floorTop, ash), outer: boreRadius },
          ],
        },
        color: "#b7b2a8",
      },
      foot("footA"),
      foot("footB"),
      foot("footC"),
    ],
    connections: [stand("footA", 0), stand("footB", 120), stand("footC", 240)],
    sites: [
      {
        id: "ashSocket",
        kind: "socket",
        direction: "along",
        at: { part: "ash", align: { y: "max" } },
      },
    ],
    stands: true,
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
