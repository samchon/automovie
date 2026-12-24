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
  const bore: Value = sum(post, FIT);
  const socket: Value = sum(bore, quantity<Dimension>("socketWall"));
  const arm: Value = sum(seatHeight, quantity<Dimension>("armHeight"));
  const mouth: Value = sum(seatHeight, scaled(0.5, depth));
  const steel = { color: "#55595f", density: MATERIAL_DENSITIES.steel };
  const mounts = WHEELCHAIR_SIDES.flatMap(({ side, sign }) =>
    WHEELCHAIR_ARM_STATIONS.map(({ name, share }) => ({
      id: `${side}-${name}`,
      sign,
      share,
    })),
  );
  // A place on a mount's upright, whose socket bears on the seat's edge.
  const at = ({ sign, share }: (typeof mounts)[number], y: Value) => ({
    part: null,
    offset: {
      x: scaled(
        sign,
        sum(scaled(0.5, quantity<Dimension>("seatWidth")), socket),
      ),
      y,
      z: scaled(share, quantity<Dimension>("seatDepth")),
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
          stations: [0, sum(depth, FOOT)].map((y) => ({ y, outer: socket, inner: bore })),
        },
      })),
      ...declareBars<Dimension>(
        mounts.flatMap((mount) => [
          {
            id: `arm-post-${mount.id}`,
            ...steel,
            color: "#c9ced3",
            radius: post,
            from: at(mount, difference(mouth, depth)),
            to: at(mount, arm),
          },
          {
            id: `arm-collar-${mount.id}`,
            ...steel,
            radius: socket,
            from: at(mount, mouth),
            to: at(mount, sum(mouth, COLLAR)),
          },
        ]),
      ),
    ],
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
      travel: sum(depth, LIFTED),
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

/** Authored running fit between a post and its socket's bore, metres on radius. */
const FIT: number = 0.0005;

/** Authored room between a lifted post's foot and its socket's mouth, metres. */
const LIFTED: number = 0.02;

/** Authored height of a post's collar, metres. */
const COLLAR: number = 0.008;

/** Authored wall under a seated post's foot, metres. */
const FOOT: number = 0.01;
