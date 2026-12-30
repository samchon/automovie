import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import { larger } from "../authored-measures/larger";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { ITransitBusPlan } from "./ITransitBusPlan";

/**
 * The driver's raised floor behind the street side's front corner, the seat on
 * it, the steering wheel on its column, whose face looks back along the
 * column at the driver, and two pedals that turn about their heels on the floor.
 *
 * @param bus The bus it stands in.
 * @param cab The author's place of the driver.
 */
export function declareTransitBusCab(
  bus: ITransitBusPlan,
  cab: AutoMovieArchetypeTransitBus.ICab,
): Readonly<{
  parts: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, never>[];
  fits: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelFit, never>[];
  connections: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, never>[];
  joints: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Affordance>, never>[];
  sites: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<Affordance>, never>[];
}> {
  const { platform, wheel, seat, across, pedals } = cab;
  const { dark, driver: look } = bus;
  const top = sum<never>(bus.floor, platform.height);
  const behind = sum<never>(bus.axle.front, bus.arch.front);
  const centre = sum<never>(bus.axle.front, wheel.ahead);
  const radius = scaled<never>(0.5, wheel.diameter);
  const rim = { part: "steering-rim" } as const;
  // The driver's right is `-X`.
  const treadles = (["accelerator", "brake"] as const).map((id) => ({
    id,
    part: `pedal-${id}`,
    heel: {
      part: null,
      offset: { x: difference<never>(across, pedals[id]), y: top, z: sum<never>(centre, pedals.ahead) },
    },
  }));
  const { parts, connections } = declareBoxes<never>([
    {
      id: "cab-platform",
      size: [platform.width, platform.height, difference<never>(difference<never>(bus.end, bus.endWall), behind)],
      on: {
        part: null,
        offset: { x: difference<never>(bus.half, bus.wall), y: bus.floor, z: behind },
      },
      by: { x: "max", y: "min", z: "min" },
      ...dark,
    },
    {
      id: "driver-pedestal",
      size: [
        seat.pedestal.width,
        difference<never>(seat.height, seat.cushion),
        seat.pedestal.depth,
      ],
      on: {
        part: null,
        offset: { x: across, y: top, z: difference<never>(centre, seat.behind) },
      },
      by: { y: "min" },
      ...dark,
    },
    {
      id: "driver-cushion",
      size: [seat.width, seat.cushion, seat.depth],
      on: { part: "driver-pedestal", align: { y: "max" } },
      by: { y: "min" },
      ...look,
    },
    {
      id: "driver-back",
      size: [seat.width, seat.back, seat.backThickness],
      on: { part: "driver-cushion", align: { y: "max", z: "min" } },
      by: { y: "min", z: "max" },
      ...look,
    },
    ...treadles.map(({ part, heel }): IAutoMovieModelDeclaration.IBind<IBoxRow, never> => ({
      id: part,
      size: [pedals.width, pedals.thickness, pedals.length],
      on: { ...heel, turn: { x: scaled<never>(-1, pedals.lean) } },
      by: { y: "min", z: "min" },
      ...dark,
    })),
  ]);
  const grip = (
    id: "leftSteeringGrip" | "rightSteeringGrip",
    side: -1 | 1,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<Affordance>, never> => ({
    id,
    symmetry: "round",
    at: {
      ...rim,
      offset: { x: scaled<never>(side, difference<never>(radius, scaled<never>(0.5, wheel.rim))) },
      facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
    aperture: wheel.rim,
  });
  return {
    parts: [
      ...parts,
      {
        id: "steering-rim",
        shape: {
          type: "tube",
          stations: [-0.5, 0.5].map((end) => ({
            y: scaled<never>(end, wheel.rim),
            outer: radius,
            inner: difference<never>(radius, wheel.rim),
          })),
        },
        ...dark,
      },
      ...declareBars<never>([
        {
          id: "steering-column",
          radius: scaled<never>(0.5, wheel.column),
          from: {
            part: null,
            offset: { x: across, y: top, z: sum<never>(centre, wheel.foot) },
          },
          to: rim,
          ...dark,
        },
        {
          id: "steering-spoke",
          radius: scaled<never>(0.5, wheel.spoke),
          from: { ...rim, offset: { x: difference<never>(scaled<never>(0.5, wheel.rim), radius) } },
          to: { ...rim, offset: { x: difference<never>(radius, scaled<never>(0.5, wheel.rim)) } },
          ...dark,
        },
      ]),
    ],
    // The spoke crosses the column's end and runs into the rim on both sides.
    fits: [
      {
        parts: ["steering-column", "steering-spoke", "steering-rim"],
        depth: larger(scaled<never>(0.5, wheel.rim), scaled<never>(0.5, wheel.spoke)),
      },
    ],
    connections: [
      ...connections,
      {
        parent: {
          part: null,
          offset: { x: across, y: sum<never>(top, wheel.height), z: centre },
          // Straight up the column from its foot.
          facing: {
            out: { x: 0, y: wheel.height, z: scaled<never>(-1, wheel.foot) },
            along: { x: 1, y: 0, z: 0 },
          },
        },
        child: rim,
      },
    ],
    joints: touching([
      {
        id: "wheel",
        kind: "hinge",
        label: "wheel",
        at: rim,
        carries: ["steering-rim", "steering-spoke"],
        rides: null,
        aperture: wheel.rim,
        radius,
        travel: scaled<never>(cab.lock, cab.ratio),
        reverse: scaled<never>(cab.lock, cab.ratio),
      },
      ...treadles.map(({ id, part, heel }): IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Affordance>, never> => ({
        id,
        kind: "hinge",
        at: {
          ...heel,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: pedals.travel,
        carries: [part],
        rides: null,
      })),
    ]),
    sites: [
      grip("leftSteeringGrip", 1),
      grip("rightSteeringGrip", -1),
      ...touching(
        treadles.map(({ id, part }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<Affordance>, never> => ({
          id: `${id}Pad`,
          at: { part, align: { y: "max" } },
          width: pedals.width,
          depth: pedals.length,
        })),
      ),
      sitting({
        id: "driverSeat" as const,
        at: { part: "driver-cushion", align: { y: "max" as const, z: "max" as const } },
        width: seat.width,
        depth: seat.depth,
      }),
    ],
  };
}

type Affordance = AutoMovieArchetypeTransitBus.Affordance;
