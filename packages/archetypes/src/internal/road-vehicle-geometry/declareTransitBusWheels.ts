import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import { AXLE } from "../vehicle-structures/AXLE";
import { declareBars } from "../vehicle-structures/declareBars";
import type { ITransitBusPlan } from "./ITransitBusPlan";
import { steerWheel } from "./steerWheel";

type Affordance = AutoMovieArchetypeTransitBus.Affordance;
type Joint = IAutoMovieModelDeclaration.IBind<IAutoMovieModelJoint<Affordance>, never>;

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
 * @param bus The bus that they carry.
 * @param cab The author's steering ratio and the lock of the axle's middle.
 */
export function declareTransitBusWheels(
  bus: ITransitBusPlan,
  cab: Pick<AutoMovieArchetypeTransitBus.ICab, "ratio" | "lock">,
): Readonly<{
  parts: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, never>[];
  fits: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelFit, never>[];
  joints: readonly Joint[];
  couplings: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, never>[];
}> {
  const { radius, width, inset } = bus.tyre;
  const { hub } = bus;
  const tread = difference<never>(bus.half, inset);
  const inside = difference<never>(tread, width);
  const pivot = difference<never>(tread, scaled<never>(0.5, width));
  const { wheelbase } = bus.axle;
  const stations = { front: bus.axle.front, rear: bus.rear };
  return {
    parts: declareBars<never>(
      WHEELS.flatMap(({ axle, side }) => {
        const tyre = `tyre-${axle}-${side}`;
        const at = (x: IAutoMovieModelDeclaration.IExpression<never>) => ({
          part: null,
          offset: { x: scaled<never>(side, x), y: radius, z: stations[axle] },
        });
        const face = (y: IAutoMovieModelDeclaration.IExpression<never>) => ({
          part: tyre,
          align: { y: "max" as const },
          offset: { y },
        });
        return [
          {
            id: tyre,
            radius,
            from: at(inside),
            to: at(tread),
            ...bus.dark,
          },
          {
            id: `hub-${axle}-${side}`,
            radius: hub.radius,
            from: face(scaled<never>(-1, hub.inside)),
            to: face(hub.proud),
            ...bus.body,
          },
        ];
      }),
    ),
    fits: WHEELS.map(({ axle, side }) => ({
      parts: [`tyre-${axle}-${side}`, `hub-${axle}-${side}`],
      depth: hub.inside,
    })),
    joints: WHEELS.flatMap(
      ({ axle, side, spin, steer }): Joint[] => {
        const centre = {
          part: null,
          offset: { x: scaled<never>(side, pivot), y: radius, z: stations[axle] },
        };
        return [
          ...(steer === null
            ? []
            : [
                {
                  id: steer,
                  kind: "hinge" as const,
                  at: {
                    ...centre,
                    facing: {
                      out: { x: 0, y: 1, z: 0 },
                      along: { x: 0, y: 0, z: 1 },
                    },
                  },
                  carries: [],
                  rides: null,
                },
              ]),
          {
            id: spin,
            kind: "hinge",
            at: { ...centre, ...AXLE },
            carries: [`tyre-${axle}-${side}`, `hub-${axle}-${side}`],
            rides: steer,
            travel: 360,
            rollingRadius: radius,
          },
        ];
      },
    ),
    couplings: WHEELS.flatMap(({ side, steer }) =>
      steer === null
        ? []
        : [
            steerWheel<never>({
              id: steer,
              ratio: cab.ratio,
              wheelbase,
              offset: scaled<never>(side, pivot),
            }),
          ],
    ),
  };
}
