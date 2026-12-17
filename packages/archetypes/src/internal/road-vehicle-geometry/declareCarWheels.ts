import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import { AXLE } from "../vehicle-structures/AXLE";
import { boxBetween } from "../vehicle-structures/boxBetween";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { mirrored } from "../vehicle-structures/mirrored";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_RECIPE_HUB_PROJECTION } from "./CAR_RECIPE_HUB_PROJECTION";
import type { CarAffordance } from "./CarAffordance";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";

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
  const radius: number = wheelDiameter / 2;
  const cap: number = 0.01;
  const outside: number = l.half + CAR_RECIPE_HUB_PROJECTION;
  const rows = WHEELS.map((wheel) => ({
    ...wheel,
    z: wheel.steer === null ? -wheelbase / 2 : wheelbase / 2,
  }));
  const { parts, connections } = declareBoxes(
    rows.map(({ name, side, z }) =>
      boxBetween(
        `hub-${name}`,
        mirrored(side, outside - cap, outside),
        [radius * 0.2, radius * 1.8],
        [z - 0.025, z + 0.025],
        CAR_LOOKS.metal,
      ),
    ),
  );
  return {
    parts: [
      ...declareBars(
        rows.map(({ name, side, z }) => ({
          id: `wheel-${name}`,
          radius,
          from: {
            part: null,
            offset: { x: side * (l.half - 0.18), y: radius, z },
          },
          to: {
            part: null,
            offset: { x: side * (outside - cap), y: radius, z },
          },
          ...CAR_LOOKS.tyre,
        })),
      ),
      ...parts,
    ],
    connections,
    joints: rows.flatMap(
      ({ name, id, steer, side, z }): IAutoMovieModelJoint<CarAffordance>[] => {
        const track: number = side * (l.half - 0.08);
        const centre: IAutoMovieModelAnchor = {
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
