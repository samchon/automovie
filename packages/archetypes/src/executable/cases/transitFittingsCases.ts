import { STANDING_BUILD } from "../../internal/vehicle-structures/STANDING_BUILD";
import { TRANSIT_BUS } from "../../internal/road-vehicle-geometry/TRANSIT_BUS";
import { RAIL_CARRIAGE_BUILD } from "../../internal/road-vehicle-geometry/RAIL_CARRIAGE_BUILD";
import { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { travelPromise } from "./internal/travelPromise";
import { travelEndState } from "./internal/travelEndState";

const bus = (straps: number): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeTransitBus.create({
    aisleWidth: 0.59,
    standingFittings: { straps },
    fareReader: true,
  });

const carriage = (straps: number): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeRailCarriage.create({
    seatHeight: 0.45,
    standingFittings: { straps },
  });

/** The grips hang level under a rail that stands over the floor. */
const hanging = (floor: string, straps: number, rail: number): IArchetypePromise[] => [
  {
    name: "the last strap's grip bar hangs 250 mm under the rail",
    read: {
      type: "distance",
      from: { site: `strapHandle${straps}` },
      to: { site: "overheadRail" },
      along: "y",
    },
    equals: STANDING_BUILD.strap.drop,
  },
  {
    name: "a strap's grip bar runs along the vehicle",
    read: {
      type: "angle",
      from: { site: "strapHandle1", axis: "x" },
      to: "z",
    },
    equals: 0,
  },
  {
    name: "the rail is 1.9 m above the floor",
    read: {
      type: "distance",
      from: { parts: [floor], align: { y: "max" } },
      to: { site: "overheadRail" },
      along: "y",
    },
    equals: rail,
  },
  {
    name: "neighbouring straps share the rail evenly",
    read: {
      type: "distance",
      from: { site: "strapHandle1" },
      to: { site: "strapHandle2" },
      along: "z",
    },
    equals: {
      read: { type: "size", site: "overheadRail", of: "length" },
      times: 1 / straps,
    },
  },
  {
    name: "a hand has room in the loop over its grip bar",
    read: {
      type: "distance",
      from: { site: "strapHandle1" },
      to: { parts: ["strap-loop-1"], align: { y: "max" } },
      along: "y",
    },
    least: 0.09,
  },
  {
    name: "the stop button stands off its housing",
    read: { type: "gap", from: ["stop-button"], to: ["stop-housing"] },
    least: 0.005,
  },
];

/** The first strap at one end of its swing, and the stop button pressed in. */
const moved = (
  straps: number,
  end: "travel" | "reverse",
): IArchetypePromise[] => [
  travelPromise("strapPendulum1", end),
  travelPromise("stopButton"),
  {
    name: "the swung strap clears the rail's hangers and the next strap",
    read: {
      type: "gap",
      from: ["strap-collar-1", "strap-band-1", "strap-loop-1"],
      to: ["rail-stay-0", "rail-stay-1", "strap-loop-2", "roof"],
    },
    least: 0.05,
  },
  {
    name: `the strap swings toward ${end === "travel" ? "+X" : "-X"}`,
    read: {
      type: "distance",
      from: { site: `strapHandle${straps}` },
      to: { site: "strapHandle1" },
      along: "x",
    },
    ...(end === "travel" ? { least: 0.1 } : { most: -0.1 }),
  },
  {
    name: "the pressed button does not reach its housing",
    read: { type: "gap", from: ["stop-button"], to: ["stop-housing"] },
    least: 0.001,
  },
];

/** The bus and the metro car with their standing passengers' fittings. */
export const transitFittingsCases: Readonly<Record<string, IArchetypeCase>> = {
  "transit-bus-fittings": {
    create: () => bus(6),
    promises: [
      ...hanging("deck", 6, TRANSIT_BUS.overhead.height),
      {
        name: "the fare reader's top is within a standing hand's reach",
        read: {
          type: "distance",
          from: { parts: ["deck"], align: { y: "max" } },
          to: { site: "fareReader" },
          along: "y",
        },
        equals: 1.18,
      },
    ],
  },
  "transit-bus-fittings-moved": {
    create: () => bus(6),
    state: travelEndState({ strapPendulum1: "travel", stopButton: "travel" }),
    promises: moved(6, "travel"),
  },
  "rail-carriage-fittings": {
    create: () => carriage(8),
    promises: hanging("cabin-floor", 8, RAIL_CARRIAGE_BUILD.overhead.height),
  },
  "rail-carriage-fittings-moved": {
    create: () => carriage(8),
    state: travelEndState({ strapPendulum1: "reverse", stopButton: "travel" }),
    promises: moved(8, "reverse"),
  },
  "transit-strap-past-its-swing": {
    create: () => bus(6),
    state: { strapPendulum1: 31 },
    faults: true,
  },
};
