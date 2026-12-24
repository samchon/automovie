import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeIceSkate } from "../../models/sport/equipment/AutoMovieArchetypeIceSkate";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeIceSkate.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;

/** Facets round the boot; a multiple of four keeps its length and its width. */
const FACETS: number = 24;

/** The runner's stations along its half length, from the heel to the toe. */
const STATIONS: readonly number[] = [-1, -0.5, 0, 0.5, 1];

/**
 * A boot on two holders over one rockered, hollow-ground runner, the toe toward
 * +Z. The boot is a sole, a wall round the foot, a toe cap and an ankle shell
 * that leans forward.
 */
export function declareIceSkate(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeIceSkate.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeIceSkate.Affordance, Dimension> {
  const foot = quantity<Dimension>("foot");
  const width = quantity<Dimension>("width");
  const wall = quantity<Dimension>("wall");
  const toe = quantity<Dimension>("toe");
  const blade = quantity<Dimension>("blade");
  const steel = quantity<Dimension>("steel");
  const thickness = quantity<Dimension>("thickness");
  const grind = quantity<Dimension>("grind");
  const spacing = quantity<Dimension>("holderSpacing");
  // The edge's height over the ice along the rocker.
  const edge = (station: number): Bind<number> =>
    scaled(station * station, quantity<Dimension>("rise"));
  const along = (station: number): Bind<number> =>
    scaled(station / 2, blade);
  const half = (side: 1 | -1): Bind<number> => scaled(side / 2, thickness);
  const band = (across: Bind<number>, length: Bind<number>, high: Bind<number>) => {
    const outside = { x: scaled(0.5, across), z: scaled(0.5, length) };
    const inside = {
      x: difference(outside.x, wall),
      z: difference(outside.z, wall),
    };
    return {
      type: "loft" as const,
      closed: true,
      outer: [0, high].map((y) => ({ y, radius: outside, segments: FACETS })),
      inner: [0, high].map((y) => ({ y, radius: inside, segments: FACETS })),
    };
  };
  const holders = [
    { name: "holder-front", side: 1 },
    { name: "holder-rear", side: -1 },
  ] as const;
  const edges = [
    { name: "left", side: 1 },
    { name: "right", side: -1 },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "iceSkate",
    name: "hockey skate",
    draw,
    parts: [
      {
        id: "boot",
        color: "#182432",
        shape: {
          type: "loft",
          outer: [0, quantity<Dimension>("sole")].map((y) => ({
            y,
            radius: { x: scaled(0.5, width), z: scaled(0.5, foot) },
            segments: FACETS,
          })),
        },
      },
      {
        id: "quarter",
        color: "#182432",
        shape: band(width, foot, quantity<Dimension>("quarter")),
      },
      {
        id: "toe-cap",
        color: "#10161d",
        shape: {
          type: "extrusion",
          outer: [
            {
              center: { x: 0, y: 0 },
              radii: { x: scaled(0.5, width), y: toe },
              from: 0,
              to: 180,
              segments: FACETS / 2,
            },
          ],
          depth: wall,
        },
      },
      {
        id: "ankle-shell",
        color: "#273645",
        shape: band(
          quantity<Dimension>("cuffWidth"),
          quantity<Dimension>("cuffLength"),
          quantity<Dimension>("collar"),
        ),
      },
      {
        id: "runner",
        color: "#adb8c0",
        shape: {
          type: "loft",
          outer: STATIONS.map((station): Bind<readonly IAutoMovieModelPoint[]> => {
            const z = along(station);
            const y = sum(edge(station), grind);
            return [
              { x: half(-1), y, z },
              { x: half(1), y, z },
              { x: half(1), y: steel, z },
              { x: half(-1), y: steel, z },
            ];
          }),
        },
      },
      // What the grindstone leaves on each side of the hollow.
      ...edges.map(({ name, side }) => ({
        id: `edge-${name}`,
        color: "#c9d2d9",
        shape: {
          type: "loft" as const,
          outer: STATIONS.map((station): Bind<readonly IAutoMovieModelPoint[]> => {
            const z = along(station);
            const y = sum(edge(station), grind);
            return [
              { x: half(side), y: edge(station), z },
              { x: half(side), y, z },
              { x: 0, y, z },
            ];
          }),
        },
      })),
      ...holders.map(({ name }) => ({
        id: name,
        color: "#ecf0ee",
        shape: {
          type: "box" as const,
          width: quantity<Dimension>("holderWidth"),
          height: quantity<Dimension>("holder"),
          depth: quantity<Dimension>("holderLength"),
        },
      })),
    ],
    connections: [
      ...holders.map(({ name, side }) => ({
        parent: {
          part: "runner",
          align: { y: "max" as const },
          offset: { z: scaled(side / 2, spacing) },
        },
        child: { part: name, align: { y: "min" as const } },
      })),
      {
        parent: {
          part: "holder-front",
          align: { y: "max" },
          offset: { z: scaled(-0.5, spacing) },
        },
        child: { part: "boot", align: { y: "min" } },
      },
      {
        parent: { part: "boot", align: { y: "max" } },
        child: { part: "quarter", align: { y: "min" } },
      },
      {
        parent: {
          part: "quarter",
          align: { y: "max", z: "max" },
          offset: { z: scaled(-1, toe) },
          turn: { x: 90 },
        },
        child: { part: "toe-cap", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: "quarter", align: { y: "max", z: "min" } },
        child: { part: "ankle-shell", align: { y: "min", z: "min" } },
      },
    ],
    joints: [
      // @todo A boot's leather bends between the foot and the shin. The engine
      // has no wall that yields, so the shell leans as one piece about its
      // front and lifts off the heel. It becomes one bending wall then.
      {
        id: "ankle",
        kind: "hinge",
        at: {
          part: "ankle-shell",
          align: { y: "min", z: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: quantity<Dimension>("flex"),
        carries: ["ankle-shell"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "boot",
        kind: "socket",
        at: { part: "boot", align: { y: "max", z: { share: 1 / 4 } } },
      },
      { id: "blade", kind: "socket", at: { part: "runner" } },
      ...edges.map(({ name, side }) => ({
        id: `${name}Edge` as const,
        kind: "socket" as const,
        at: { part: "runner", offset: { x: half(side) } },
      })),
    ],
    relations: [
      { type: "apart", things: ["toe-cap"], from: ["ankle-shell"] },
      { type: "apart", things: ["holder-front"], from: ["holder-rear"] },
      { type: "on", things: ["holder-front", "holder-rear"], of: "boot" },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
