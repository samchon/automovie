import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBagFittings } from "./IBagFittings";

type Dimension = AutoMovieArchetypeBag.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const WHEELS = [
  { id: "wheel-left", joint: "wheelSpinLeft", sign: 1 },
  { id: "wheel-right", joint: "wheelSpinRight", sign: -1 },
] as const;

const ARMS = [
  { id: "left", sign: 1, near: "min" },
  { id: "right", sign: -1, near: "max" },
] as const;

/** A fork arm's inner side from its wheel's middle, and its thickness, in wheel widths. */
const ARM_GAP: number = 0.6;
const ARM_WIDTH: number = 0.25;

/**
 * A suitcase's two wheels behind its back face, each spinning on a pin between
 * the two arms of a fork that stands out of the case.
 */
export function declareBagWheels(): IBagFittings {
  const radius = scaled<Dimension>(0.5, quantity("wheelDiameter"));
  const width = quantity<Dimension>("wheelWidth");
  const back = scaled<Dimension>(-0.5, quantity("depth"));
  const z = difference<Dimension>(back, scaled(1.1, radius));
  const centre = (sign: number): Bind =>
    scaled(
      sign,
      difference<Dimension>(scaled(0.5, quantity<Dimension>("width")), width),
    );
  const station = (at: number, outer: number) => ({
    y: scaled(at, width),
    outer: scaled(outer, radius),
    inner: scaled(0.2, radius),
  });
  return {
    parts: WHEELS.flatMap((wheel): Node<IAutoMovieModelElement>[] => [
      {
        id: wheel.id,
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            station(0, 0.9),
            station(0.1, 1),
            station(0.9, 1),
            station(1, 0.9),
          ],
        },
        color: "#22262b",
      },
      {
        id: `${wheel.id}-axle`,
        shape: {
          type: "strut",
          radius: scaled(0.15, radius),
          from: {
            part: null,
            offset: {
              x: difference(
                centre(wheel.sign),
                scaled(ARM_GAP + ARM_WIDTH, width),
              ),
              y: radius,
              z,
            },
          },
          to: {
            part: null,
            offset: {
              x: sum(centre(wheel.sign), scaled(ARM_GAP + ARM_WIDTH, width)),
              y: radius,
              z,
            },
          },
        },
        color: "#8a8d91",
      },
      ...ARMS.map(
        (arm): Node<IAutoMovieModelElement> => ({
          id: `${wheel.id}-arm-${arm.id}`,
          shape: {
            type: "box",
            width: scaled(ARM_WIDTH, width),
            height: scaled(0.7, radius),
            depth: scaled(1.45, radius),
          },
          color: "#3d4a5c",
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
              x: sum(centre(wheel.sign), scaled(arm.sign * ARM_GAP, width)),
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
        kind: "wheel",
        at: {
          part: null,
          offset: { x: centre(wheel.sign), y: radius, z },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: 360,
        carries: [wheel.id],
        rides: null,
      }),
    ),
    sites: [],
  };
}
