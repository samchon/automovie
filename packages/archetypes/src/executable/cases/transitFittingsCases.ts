import { STANDING_BUILD } from "../../internal/templates/transport/vehicle-structures/STANDING_BUILD";
import { TRANSIT_BUS } from "../../internal/templates/transport/road-vehicle-geometry/TRANSIT_BUS";
import { AutoMovieArchetypeTransitBus } from "../../templates/vehicles/AutoMovieArchetypeTransitBus";
import { AutoMovieArchetypeRailCarriage } from "../../templates/vehicles/AutoMovieArchetypeRailCarriage";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { travelPromise } from "./internal/travelPromise";
import { travelEndState } from "./internal/travelEndState";

const bus = (straps: number): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeTransitBus.part({
    aisleWidth: 0.59,
    standingFittings: { straps },
    fareReader: true,
  });

const carriage = (straps: number): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeRailCarriage.part({
    seatHeight: 0.45,
    standingFittings: { straps },
  });

/** The grips hang level under a rail that stands over the floor. */
const hanging = (floor: string, straps: number, rail: number, stopHousing: string): IArchetypePromise[] => [
  {
    name: "the last strap's grip bar hangs 250 mm under the rail",
    read: {
      type: "distance",
      from: { site: `strapGrip${straps}` },
      to: { site: "overheadRail" },
      along: "y",
    },
    equals: STANDING_BUILD.strap.drop,
  },
  {
    name: "a strap's grip bar runs along the vehicle",
    read: {
      type: "angle",
      from: { site: "strapGrip1", axis: "x" },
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
      from: { site: "strapGrip1" },
      to: { site: "strapGrip2" },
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
      from: { site: "strapGrip1" },
      to: { parts: ["strapPendulum1-crown"], align: { y: "max" } },
      along: "y",
    },
    least: 0.09,
  },
  {
    name: "the stop button stands off its housing",
    read: { type: "gap", from: ["stopButton-cap"], to: [stopHousing] },
    least: 0.005,
  },
];

/** The first strap at one end of its swing, and the stop button pressed in. */
const moved = (
  straps: number,
  end: "travel" | "reverse",
  stopHousing: string,
  stays: readonly string[],
  roof: string,
): IArchetypePromise[] => [
  travelPromise("strapPendulum1", end),
  travelPromise("stopButton"),
  {
    name: "the swung strap clears the rail's hangers and the next strap",
    read: {
      type: "gap",
      from: ["strapPendulum1-collar", "strapPendulum1-band", "strapPendulum1-bar"],
      to: [...stays, "strapPendulum2-bar", roof],
    },
    least: 0.05,
  },
  {
    name: `the strap swings toward ${end === "travel" ? "+X" : "-X"}`,
    read: {
      type: "distance",
      from: { site: `strapGrip${straps}` },
      to: { site: "strapGrip1" },
      along: "x",
    },
    ...(end === "travel" ? { least: 0.1 } : { most: -0.1 }),
  },
  {
    name: "the pressed button does not reach its housing",
    read: { type: "gap", from: ["stopButton-cap"], to: [stopHousing] },
    least: 0.001,
  },
];

/** The bus and the metro car with their standing passengers' fittings. */
export const transitFittingsCases: Readonly<Record<string, IArchetypeCase>> = {
  "transit-bus-fittings": {
    create: () => bus(6),
    promises: [
      ...hanging("body-deck", 6, TRANSIT_BUS.overhead.height, "body-stopHousing"),
      {
        name: "the fare reader's top is within a standing hand's reach",
        read: {
          type: "distance",
          from: { parts: ["body-deck"], align: { y: "max" } },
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
    promises: moved(6, "travel", "body-stopHousing", ["stay[stay0]", "stay[stay1]"], "body-roof"),
  },
  "rail-carriage-fittings": {
    create: () => carriage(8),
    promises: hanging("body-floor", 8, AutoMovieArchetypeRailCarriage.BUILD.overhead.height, "body-stopHousing"),
  },
  "rail-carriage-fittings-moved": {
    create: () => carriage(8),
    state: travelEndState({ strapPendulum1: "reverse", stopButton: "travel" }),
    promises: moved(8, "reverse", "body-stopHousing", ["stay0", "stay1"], "body-roof"),
  },
  "transit-strap-past-its-swing": {
    create: () => bus(6),
    state: { strapPendulum1: 31 },
    faults: true,
  },
};
