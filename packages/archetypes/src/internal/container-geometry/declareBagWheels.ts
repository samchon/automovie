import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBagFittings } from "./IBagFittings";
import type { IBagMade } from "./IBagMade";

type Dimension = AutoMovieArchetypeBag.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const WHEELS = [
  { id: "wheel-left", joint: "leftWheel", sign: 1 },
  { id: "wheel-right", joint: "rightWheel", sign: -1 },
] as const;

const ARMS = [
  { id: "left", sign: 1, near: "min" },
  { id: "right", sign: -1, near: "max" },
] as const;

/**
 * A suitcase's two wheels behind its back face, each spinning on a pin between
 * the two arms of a fork that stands out of the case.
 */
export function declareBagWheels(
  build: IBagMade,
): IBagFittings {
  const { fork } = build;
  const radius = scaled<Dimension>(0.5, quantity("wheelDiameter"));
  const width = quantity<Dimension>("wheelWidth");
  const back = scaled<Dimension>(-0.5, quantity("depth"));
  const z = difference<Dimension>(back, scaled(fork.stand, radius));
  const centre = (sign: number): Bind =>
    scaled(
      sign,
      difference<Dimension>(scaled(0.5, quantity<Dimension>("width")), width),
    );
  const station = (at: Bind, outer: number) => ({
    y: scaled(at, width),
    outer: scaled(outer, radius),
    inner: scaled(fork.bore, radius),
  });
  return {
    parts: WHEELS.flatMap((wheel): Node<IAutoMovieModelElement>[] => [
      {
        id: wheel.id,
        shape: {
          type: "tube",
          stations: [
            station(0, fork.shoulder),
            station(fork.chamfer, 1),
            station(difference<never>(1, fork.chamfer), 1),
            station(1, fork.shoulder),
          ],
        },
        color: build.colors.trim,
      },
      {
        id: `${wheel.id}-axle`,
        shape: {
          type: "strut",
          radius: scaled(fork.pin, radius),
          from: {
            part: null,
            offset: {
              x: difference(
                centre(wheel.sign),
                scaled(sum<never>(fork.gap, fork.arm), width),
              ),
              y: radius,
              z,
            },
          },
          to: {
            part: null,
            offset: {
              x: sum(centre(wheel.sign), scaled(sum<never>(fork.gap, fork.arm), width)),
              y: radius,
              z,
            },
          },
        },
        color: build.colors.metal,
      },
      ...ARMS.map(
        (arm): Node<IAutoMovieModelElement> => ({
          id: `${wheel.id}-arm-${arm.id}`,
          shape: {
            type: "box",
            width: scaled(fork.arm, width),
            height: scaled(fork.height, radius),
            depth: scaled(fork.length, radius),
          },
          color: build.colors.forks,
        }),
      ),
    ]),
    connections: WHEELS.flatMap((wheel): Node<IAutoMovieModelConnection>[] => [
      {
        parent: {
          part: null,
          offset: { x: centre(wheel.sign), y: radius, z },
          turn: { z: -90 },
        },
        child: { part: wheel.id, align: { y: "center" } },
      },
      ...ARMS.map(
        (arm): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: null,
            offset: {
              x: sum(centre(wheel.sign), scaled(scaled<never>(arm.sign, fork.gap), width)),
              y: radius,
              z: back,
            },
          },
          child: {
            part: `${wheel.id}-arm-${arm.id}`,
            align: { x: arm.near, y: "center", z: "max" },
          },
        }),
      ),
    ]),
    joints: WHEELS.map(
      (
        wheel,
      ): Node<IAutoMovieModelJoint<AutoMovieArchetypeBag.Affordance>> => ({
        id: wheel.joint,
        kind: "hinge",
        at: {
          part: null,
          offset: { x: centre(wheel.sign), y: radius, z },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: 360,
        reverse: 360,
        rollingRadius: radius,
        strength: FREE_AXLE,
        carries: [wheel.id],
        rides: null,
      }),
    ),
    fits: WHEELS.map((wheel) => ({
      parts: [`${wheel.id}-axle`, `${wheel.id}-arm-left`, `${wheel.id}-arm-right`],
      depth: scaled(fork.pin, radius),
    })),
    sites: [],
    pairs: [["leftWheel", "rightWheel"]],
  };
}
