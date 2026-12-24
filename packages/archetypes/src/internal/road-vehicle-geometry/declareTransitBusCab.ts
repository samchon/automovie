import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import { touching } from "../contact-surfaces/touching";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { TRANSIT_BUS } from "./TRANSIT_BUS";

type Affordance = AutoMovieArchetypeTransitBus.Affordance;

const DARK = { color: "#2d343a" };
const SEAT = { color: "#3a4046" };

/**
 * The driver's raised floor behind the street side's front corner, the seat on
 * it and the steering wheel on its column, whose face looks back along the
 * column at the driver.
 *
 * @param cab The author's place of the driver.
 */
export function declareTransitBusCab(
  cab: AutoMovieArchetypeTransitBus.ICab,
): Readonly<{
  parts: readonly IAutoMovieModelElement[];
  connections: readonly IAutoMovieModelConnection[];
  joints: readonly IAutoMovieModelJoint<Affordance>[];
  sites: readonly IAutoMovieModelSite<Affordance>[];
}> {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  const { platform, wheel, seat, across } = cab;
  const top: number = bus.floor + platform.height;
  const behind: number = bus.front + bus.arch.front;
  const centre: number = bus.front + wheel.ahead;
  const radius: number = 0.5 * wheel.diameter;
  const thickness: number = 0.1;
  const rim = { part: "steering-rim" } as const;
  const { parts, connections } = declareBoxes([
    {
      id: "cab-platform",
      size: [platform.width, platform.height, bus.end - bus.endWall - behind],
      on: {
        part: null,
        offset: { x: bus.half - bus.wall, y: bus.floor, z: behind },
      },
      by: { x: "max", y: "min", z: "min" },
      ...DARK,
    },
    {
      id: "driver-pedestal",
      size: [0.6 * seat.width, seat.height - thickness, 0.6 * seat.depth],
      on: {
        part: null,
        offset: { x: across, y: top, z: centre - seat.behind },
      },
      by: { y: "min" },
      ...DARK,
    },
    {
      id: "driver-cushion",
      size: [seat.width, thickness, seat.depth],
      on: { part: "driver-pedestal", align: { y: "max" } },
      by: { y: "min" },
      ...SEAT,
    },
    {
      id: "driver-back",
      size: [seat.width, seat.back, 0.08],
      on: { part: "driver-cushion", align: { y: "max", z: "min" } },
      by: { y: "min", z: "max" },
      ...SEAT,
    },
  ]);
  const grip = (
    id: "leftSteeringGrip" | "rightSteeringGrip",
    side: -1 | 1,
  ): IAutoMovieModelSite<Affordance> => ({
    id,
    kind: "handle",
    symmetry: "round",
    at: {
      ...rim,
      offset: { x: side * (radius - 0.5 * wheel.rim) },
      facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
    grip: "power",
    aperture: wheel.rim,
  });
  return {
    parts: [
      ...parts,
      {
        id: "steering-rim",
        shape: {
          type: "tube",
          segments: 32,
          stations: [-0.5, 0.5].map((end) => ({
            y: end * wheel.rim,
            outer: radius,
            inner: radius - wheel.rim,
          })),
        },
        ...DARK,
      },
      ...declareBars([
        {
          id: "steering-column",
          radius: 0.03,
          from: {
            part: null,
            offset: { x: across, y: top, z: centre + wheel.foot },
          },
          to: rim,
          ...DARK,
        },
        {
          id: "steering-spoke",
          radius: 0.4 * wheel.rim,
          from: { ...rim, offset: { x: 0.5 * wheel.rim - radius } },
          to: { ...rim, offset: { x: radius - 0.5 * wheel.rim } },
          ...DARK,
        },
      ]),
    ],
    connections: [
      ...connections,
      {
        parent: {
          part: null,
          offset: { x: across, y: top + wheel.height, z: centre },
          // Straight up the column from its foot.
          facing: {
            out: { x: 0, y: wheel.height, z: -wheel.foot },
            along: { x: 1, y: 0, z: 0 },
          },
        },
        child: rim,
      },
    ],
    joints: touching([
      {
        id: "wheel",
        kind: "wheel",
        at: rim,
        carries: ["steering-rim", "steering-spoke"],
        rides: null,
        grip: "power",
        aperture: wheel.rim,
        radius,
        travel: cab.lock * cab.ratio,
      },
    ]),
    sites: [
      grip("leftSteeringGrip", 1),
      grip("rightSteeringGrip", -1),
      {
        id: "driverSeat",
        kind: "seat",
        at: { part: "driver-cushion", align: { y: "max", z: "max" } },
        width: seat.width,
        depth: seat.depth,
        back: seat.back,
      },
    ],
  };
}
