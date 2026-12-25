import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { AXLE } from "../vehicle-structures/AXLE";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { CarAffordance } from "./CarAffordance";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { steeredWheelTable } from "./steeredWheelTable";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

const UP = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };

const WHEELS = [
  { name: "front-left", id: "frontLeft", steer: "frontLeftWheel", side: 1 },
  { name: "front-right", id: "frontRight", steer: "frontRightWheel", side: -1 },
  { name: "rear-left", id: "rearLeft", steer: null, side: 1 },
  { name: "rear-right", id: "rearRight", steer: null, side: -1 },
] as const;

/**
 * The road wheels, inside the body's sides. Each spins about its axle, the front
 * pair's spins ride their steering about the tyre's middle, and every wheel
 * rides its own vertical suspension on the chassis.
 */
export function declareCarWheels(l: ICarLayout): ICarGroup {
  const { wheelbase, wheelDiameter, steeringRatio, lockTurns, bumpTravel, droopTravel, tyreWidth } =
    l.d;
  const radius: Bind<number> = {
    operator: "*",
    left: 0.5,
    right: wheelDiameter,
  };
  const { cap } = l.build.hub;
  const hub: Bind<number> = {
    operator: "*",
    left: l.build.hub.share,
    right: radius,
  };
  const outer: Bind<number> = difference(
    difference(l.half, l.d.wheelInset),
    cap,
  );
  const inner: Bind<number> = difference(outer, tyreWidth);
  const pivot: Bind<number> = difference(outer, scaled(0.5, tyreWidth));
  const axle: Bind<number> = { operator: "*", left: 0.5, right: wheelbase };
  const rows = WHEELS.map((wheel) => ({
    ...wheel,
    z: wheel.steer === null
      ? { operator: "*", left: -1, right: axle } as const
      : axle,
  }));
  // Each hub caps its tyre's outer end.
  const { parts, connections } = declareBoxes<CarDimension>(
    rows.map(({ name, side }) => ({
      id: `hub-${name}`,
      size: [cap, hub, l.build.hub.width] as const,
      on: {
        part: `wheel-${name}`,
        align: { y: "max" },
        axes: "model",
        // The tyre's local Y follows the axle. Stand the cap along model Y at rest.
        turn: { x: 0, y: 0, z: 0 },
        offset: { x: { operator: "*", left: 0.5, right: { operator: "*", left: side, right: cap } } },
      } as const,
      ...l.looks.metal,
    })),
  );
  return {
    parts: [
      ...declareBars<CarDimension>(
        rows.map(({ name, side, z }) => ({
          id: `wheel-${name}`,
          radius,
          from: {
            part: null,
            offset: { x: { operator: "*", left: side, right: inner }, y: radius, z },
          },
          to: {
            part: null,
            offset: { x: { operator: "*", left: side, right: outer }, y: radius, z },
          },
          ...l.looks.tyre,
        })),
      ),
      ...parts,
    ],
    connections,
    joints: rows.flatMap(
      (
        { name, id, steer, side, z },
      ): Bind<IAutoMovieModelJoint<CarAffordance>>[] => {
        const track: Bind<number> = { operator: "*", left: side, right: pivot };
        const centre: Bind<IAutoMovieModelAnchor> = {
          part: null,
          offset: { x: track, y: radius, z },
        };
        return [
          {
            id: `${id}Suspension`,
            kind: "slider",
            at: { ...centre, facing: { out: AHEAD, along: UP } },
            carries: [],
            travel: bumpTravel,
            reverse: droopTravel,
          },
          ...(steer === null
            ? []
            : [
                {
                  id: steer,
                  kind: "hinge",
                  at: { ...centre, facing: { out: UP, along: AHEAD } },
                  carries: [],
                  rides: `${id}Suspension`,
                } as const,
              ]),
          {
            id: `${id}Spin`,
            kind: "hinge",
            at: { ...centre, ...AXLE },
            carries: [`wheel-${name}`, `hub-${name}`],
            rides: steer ?? `${id}Suspension`,
            travel: 360,
            rollingRadius: radius,
          },
        ];
      },
    ),
    couplings: rows.flatMap(({ steer, side }) =>
      steer === null
        ? []
        : [
            {
              type: "table" as const,
              id: `${steer}Steering`,
              leader: { of: "wheel" },
              follower: { of: steer },
              rows: steeredWheelTable<CarDimension>({
                lock: scaled(180, lockTurns),
                ratio: steeringRatio,
                wheelbase,
                offset: { operator: "*", left: side, right: pivot },
              }),
            },
          ],
    ),
  };
}
