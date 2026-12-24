import type {
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelVehicle,
} from "@automovie/interface";

import type { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import { AXLE } from "../vehicle-structures/AXLE";
import { declareBars } from "../vehicle-structures/declareBars";
import { TRANSIT_BUS } from "./TRANSIT_BUS";

type Affordance = AutoMovieArchetypeTransitBus.Affordance;

const WHEELS = [
  { axle: "front", side: 1, spin: "frontLeftSpin", steer: "frontLeftWheel" },
  { axle: "front", side: -1, spin: "frontRightSpin", steer: "frontRightWheel" },
  { axle: "rear", side: 1, spin: "rearLeftSpin", steer: null },
  { axle: "rear", side: -1, spin: "rearRightSpin", steer: null },
] as const;

/**
 * The four road wheels. Each spins about its axle, and the front pair turns
 * about the tyre's middle as the steering wheel asks.
 *
 * @param cab The author's steering lock and ratio.
 */
export function declareTransitBusWheels(
  cab: Pick<AutoMovieArchetypeTransitBus.ICab, "lock" | "ratio">,
): Readonly<{
  parts: readonly IAutoMovieModelElement[];
  joints: readonly IAutoMovieModelJoint<Affordance>[];
  runningGear: IAutoMovieModelVehicle.IAckermann<Affordance, never>;
}> {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  // A tyre stands 0.03 m in from the body's side, its width further in.
  const tread: number = bus.half - 0.03;
  const inside: number = tread - bus.tyre;
  const pivot: number = tread - 0.5 * bus.tyre;
  const wheelbase: number = bus.front - bus.rear;
  return {
    parts: declareBars(
      WHEELS.flatMap(({ axle, side }) => {
        const tyre = `tyre-${axle}-${side}`;
        const at = (x: number) => ({
          part: null,
          offset: { x: side * x, y: bus.radius, z: bus[axle] },
        });
        const face = (y: number) => ({
          part: tyre,
          align: { y: "max" as const },
          offset: { y },
        });
        return [
          {
            id: tyre,
            radius: bus.radius,
            from: at(inside),
            to: at(tread),
            color: "#2d343a",
          },
          {
            id: `hub-${axle}-${side}`,
            radius: 0.21,
            from: face(-0.01),
            to: face(0.018),
            color: "#bfcccf",
          },
        ];
      }),
    ),
    joints: WHEELS.flatMap(
      ({ axle, side, spin, steer }): IAutoMovieModelJoint<Affordance>[] => {
        const centre = {
          part: null,
          offset: { x: side * pivot, y: bus.radius, z: bus[axle] },
        };
        return [
          ...(steer === null
            ? []
            : [
                {
                  id: steer,
                  kind: "wheel" as const,
                  at: {
                    ...centre,
                    facing: {
                      out: { x: 0, y: 1, z: 0 },
                      along: { x: 0, y: 0, z: 1 },
                    },
                  },
                  carries: [],
                  rides: null,
                  follows: {
                    type: "ackermann" as const,
                    id: "wheel",
                    ratio: cab.ratio,
                    wheelbase,
                    offset: side * pivot,
                    // Mean road-wheel angle between two rows of the table, degrees.
                    step: 1,
                  },
                },
              ]),
          {
            id: spin,
            kind: "knob",
            at: { ...centre, ...AXLE },
            carries: [`tyre-${axle}-${side}`, `hub-${axle}-${side}`],
            rides: steer,
            travel: 360,
            rollingRadius: bus.radius,
          },
        ];
      },
    ),
    runningGear: {
      type: "ackermann",
      wheelbase,
      track: { along: "x", from: "frontRightWheel", to: "frontLeftWheel" },
      rear: -bus.rear,
      column: "wheel",
      ratio: cab.ratio,
      lock: cab.lock * cab.ratio,
      wheels: WHEELS.map(({ spin, steer }) => ({
        spin,
        ...(steer === null ? {} : { steer }),
        radius: bus.radius,
      })),
    },
  };
}
