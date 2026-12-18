import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { AXLE } from "../vehicle-structures/AXLE";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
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
  const radius: number = sumArchetypeTerms([0.5, wheelDiameter]);
  const cap: number = 0.01;
  const outside: number = sumArchetypeTerms(
    [1, l.half],
    [CAR_RECIPE_HUB_PROJECTION],
  );
  const hub: number = sumArchetypeTerms([1.6, radius]);
  const inner: number = sumArchetypeTerms([1, l.half], [-0.18]);
  const outer: number = sumArchetypeTerms([1, outside], [-cap]);
  const pivot: number = sumArchetypeTerms([1, l.half], [-0.08]);
  const rows = WHEELS.map((wheel) => ({
    ...wheel,
    z: sumArchetypeTerms([wheel.steer === null ? -0.5 : 0.5, wheelbase]),
  }));
  // Each hub caps its tyre's outer end.
  const { parts, connections } = declareBoxes(
    rows.map(({ name, side }) => ({
      id: `hub-${name}`,
      size: [cap, hub, 0.05] as const,
      on: {
        part: `wheel-${name}`,
        align: { y: "max" },
        axes: "model",
        offset: { x: (side * cap) / 2 },
      } as const,
      ...CAR_LOOKS.metal,
    })),
  );
  return {
    parts: [
      ...declareBars(
        rows.map(({ name, side, z }) => ({
          id: `wheel-${name}`,
          radius,
          from: {
            part: null,
            offset: { x: sumArchetypeTerms([side, inner]), y: radius, z },
          },
          to: {
            part: null,
            offset: { x: sumArchetypeTerms([side, outer]), y: radius, z },
          },
          ...CAR_LOOKS.tyre,
        })),
      ),
      ...parts,
    ],
    connections,
    joints: rows.flatMap(
      ({ name, id, steer, side, z }): IAutoMovieModelJoint<CarAffordance>[] => {
        const track: number = sumArchetypeTerms([side, pivot]);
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
