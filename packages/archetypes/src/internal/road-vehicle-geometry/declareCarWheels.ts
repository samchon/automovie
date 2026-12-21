import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
} from "@automovie/interface";
import type { CarDimension } from "./CarDimension";

import { AXLE } from "../vehicle-structures/AXLE";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_RECIPE_HUB_PROJECTION } from "./CAR_RECIPE_HUB_PROJECTION";
import type { CarAffordance } from "./CarAffordance";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";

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
 * The road wheels. Each spins about its axle, the front pair's spins ride their
 * steering, and every wheel rides its own vertical suspension on the chassis.
 */
export function declareCarWheels(l: ICarLayout): ICarGroup {
  const { wheelbase, wheelDiameter, steeringRatio, bumpTravel, droopTravel } =
    l.d;
  const radius: Bind<number> = { operator: "*", left: 0.5, right: wheelDiameter };
  const cap = 0.01;
  const outside: Bind<number> = { operator: "+", left: l.half, right: CAR_RECIPE_HUB_PROJECTION };
  const hub: Bind<number> = { operator: "*", left: 1.6, right: radius };
  const inner: Bind<number> = { operator: "-", left: l.half, right: 0.18 };
  const outer: Bind<number> = { operator: "-", left: outside, right: cap };
  const pivot: Bind<number> = { operator: "-", left: l.half, right: 0.08 };
  const axle: Bind<number> = { operator: "*", left: 0.5, right: wheelbase };
  const rows = WHEELS.map((wheel) => ({
    ...wheel,
    z: wheel.steer === null ? { operator: "*", left: -1, right: axle } as const : axle,
  }));
  // Each hub caps its tyre's outer end.
  const { parts, connections } = declareBoxes<CarDimension>(
    rows.map(({ name, side }) => ({
      id: `hub-${name}`,
      size: [cap, hub, 0.05] as const,
      on: {
        part: `wheel-${name}`,
        align: { y: "max" },
        axes: "model",
        // The tyre's local Y follows the axle. Stand the cap along model Y at rest.
        turn: { x: 0, y: 0, z: 0 },
        offset: { x: { operator: "*", left: 0.5, right: { operator: "*", left: side, right: cap } } },
      } as const,
      ...CAR_LOOKS.metal,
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
          ...CAR_LOOKS.tyre,
        })),
      ),
      ...parts,
    ],
    connections,
    joints: rows.flatMap(
      ({ name, id, steer, side, z }): Bind<IAutoMovieModelJoint<CarAffordance>>[] => {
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
                  kind: "wheel",
                  at: { ...centre, facing: { out: UP, along: AHEAD } },
                  carries: [],
                  rides: `${id}Suspension`,
                  follows: {
                    type: "ackermann",
                    id: "wheel",
                    ratio: steeringRatio,
                    wheelbase,
                    offset: track,
                    // Mean road-wheel angle between steering-table rows, degrees.
                    step: 1,
                  },
                } as const,
              ]),
          {
            id: `${id}Spin`,
            kind: "knob",
            at: { ...centre, ...AXLE },
            carries: [`wheel-${name}`, `hub-${name}`],
            rides: steer ?? `${id}Suspension`,
            travel: 360,
          },
        ];
      },
    ),
  };
}
