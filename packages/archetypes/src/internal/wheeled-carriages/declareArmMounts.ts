import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareBars } from "../vehicle-structures/declareBars";
import type { IWheelchairFittings } from "./IWheelchairFittings";
import { WHEELCHAIR_ARM_STATIONS } from "./WHEELCHAIR_ARM_STATIONS";
import { WHEELCHAIR_SIDES } from "./WHEELCHAIR_SIDES";

/**
 * Two posts under each armrest standing in sockets on the seat's side. A
 * collar on each post rests on its socket's mouth, and the armrest lifts
 * straight up until the posts have left the sockets. Half a post's depth stands
 * above the seat's front edge and half below.
 */
export function declareArmMounts(): IWheelchairFittings {
  const seatHeight = quantity<Dimension>("seatHeight");
  const depth: Value = quantity<Dimension>("postDepth");
  const post: Value = scaled(0.5, quantity<Dimension>("postDiameter"));
  const bore: Value = sum(post, quantity<Dimension>("postFit"));
  const socket: Value = sum(bore, quantity<Dimension>("socketWall"));
  const arm: Value = sum(seatHeight, quantity<Dimension>("armHeight"));
  const mouth: Value = sum(seatHeight, scaled(0.5, depth));
  const steel = { color: "frame", density: MATERIAL_DENSITIES.steel };
  const mounts = WHEELCHAIR_SIDES.flatMap(({ side, sign }) =>
    WHEELCHAIR_ARM_STATIONS.map(({ name, along }) => ({
      id: `${side}-${name}`,
      sign,
      along,
    })),
  );
  // A place on a mount's upright, whose socket bears on the seat's edge.
  const at = ({ sign, along }: (typeof mounts)[number], y: Value) => ({
    part: null,
    offset: {
      x: scaled(
        sign,
        sum(scaled(0.5, quantity<Dimension>("seatWidth")), socket),
      ),
      y,
      z: {
        operator: "*" as const,
        left: quantity<Dimension>(along),
        right: quantity<Dimension>("seatDepth"),
      },
    },
  });
  return {
    parts: [
      ...mounts.map(({ id }) => ({
        id: `arm-socket-${id}`,
        ...steel,
        shape: {
          type: "tube" as const,
          radii: "face" as const,
          stations: [0, sum(depth, quantity<Dimension>("socketFloor"))].map((
            y,
          ) => ({ y, outer: socket, inner: bore })),
        },
      })),
      ...declareBars<Dimension>(
        mounts.flatMap((mount) => [
          {
            id: `arm-post-${mount.id}`,
            ...steel,
            color: "lever",
            radius: post,
            from: at(mount, difference(mouth, depth)),
            to: at(mount, arm),
          },
          {
            id: `arm-collar-${mount.id}`,
            ...steel,
            radius: socket,
            from: at(mount, mouth),
            to: at(mount, sum(mouth, quantity<Dimension>("postCollar"))),
          },
        ]),
      ),
    ],
    // Each post goes through its collar and into the armrest's middle.
    fits: mounts.flatMap(({ id }) => [
      { parts: [`arm-post-${id}`, `arm-collar-${id}`], depth: post },
      {
        parts: [`arm-post-${id}`, `arm-${id.split("-")[0]}`],
        depth: scaled(0.5, quantity<Dimension>("armThickness")),
      },
    ]),
    connections: mounts.map((mount) => ({
      parent: at(mount, mouth),
      child: { part: `arm-socket-${mount.id}`, align: { y: "max" as const } },
    })),
    joints: WHEELCHAIR_SIDES.map(({ side, sign }) => ({
      id: `${side}ArmRelease` as const,
      kind: "slider" as const,
      at: {
        part: `arm-${side}`,
        axes: "model" as const,
        facing: { out: { x: sign, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      travel: sum(depth, quantity<Dimension>("postLift")),
      carries: [
        `arm-${side}`,
        ...WHEELCHAIR_ARM_STATIONS.flatMap(({ name }) => [
          `arm-post-${side}-${name}`,
          `arm-collar-${side}-${name}`,
        ]),
      ],
      rides: null,
    })),
    sites: [],
  };
}
type Dimension = AutoMovieArchetypeWheelchair.Dimension;

type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
