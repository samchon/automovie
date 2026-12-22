import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareBars } from "../vehicle-structures/declareBars";
import type { IWheelchairFittings } from "./IWheelchairFittings";

type Dimension = AutoMovieArchetypeWheelchair.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** The sockets' outer radius, metres. */
const SOCKET: number = 0.014;

/** The sockets' bore radius, metres, with a running fit round the post. */
const BORE: number = 0.0095;

/** The posts' radius, metres. */
const POST: number = 0.009;

/** The socket's middle outside the seat's edge, metres: its wall bears there. */
const OUTSIDE: number = 0.012;

/** The socket's mouth above, and its foot below, the seat's front edge, metres. */
const MOUTH: number = 0.04;
const FOOT: number = 0.05;

/** How far a post reaches down into its socket, metres. */
const ENGAGED: number = 0.08;

/** Room between a lifted post's foot and the socket's mouth, metres. */
const LIFTED: number = 0.02;

/** Stations of the rear and the front post as shares of the seat's depth. */
const STATIONS = [
  { name: "rear", share: 0.15 },
  { name: "front", share: 0.6 },
] as const;

/**
 * Two posts under each armrest standing in sockets on the seat's side. A
 * collar on each post rests on its socket's mouth, and the armrest lifts
 * straight up until the posts have left the sockets. Every size is authored.
 */
export function declareArmMounts(): IWheelchairFittings {
  const seatHeight = quantity<Dimension>("seatHeight");
  const arm: Value = sum(seatHeight, quantity<Dimension>("armHeight"));
  const mouth: Value = sum(seatHeight, MOUTH);
  const mounts = (
    [
      { side: "left", sign: 1 },
      { side: "right", sign: -1 },
    ] as const
  ).flatMap(({ side, sign }) =>
    STATIONS.map(({ name, share }) => ({ id: `${side}-${name}`, sign, share })),
  );
  // A place on a mount's upright, so high above the ground.
  const at = ({ sign, share }: (typeof mounts)[number], y: Value) => ({
    part: null,
    offset: {
      x: scaled(
        sign,
        sum(scaled(0.5, quantity<Dimension>("seatWidth")), OUTSIDE),
      ),
      y,
      z: scaled(share, quantity<Dimension>("seatDepth")),
    },
  });
  return {
    parts: [
      ...mounts.map(({ id }) => ({
        id: `arm-socket-${id}`,
        color: "#55595f",
        shape: {
          type: "tube" as const,
          segments: 24,
          radii: "face" as const,
          stations: [0, FOOT + MOUTH].map((y) => ({
            y,
            outer: SOCKET,
            inner: BORE,
          })),
        },
      })),
      ...declareBars<Dimension>(
        mounts.flatMap((mount) => [
          {
            id: `arm-post-${mount.id}`,
            color: "#c9ced3",
            radius: POST,
            from: at(mount, sum(seatHeight, MOUTH - ENGAGED)),
            to: at(mount, arm),
          },
          {
            id: `arm-collar-${mount.id}`,
            color: "#55595f",
            radius: SOCKET,
            from: at(mount, mouth),
            to: at(mount, sum(mouth, 0.008)),
          },
        ]),
      ),
    ],
    connections: mounts.map((mount) => ({
      parent: at(mount, sum(seatHeight, -FOOT)),
      child: { part: `arm-socket-${mount.id}`, align: { y: "min" as const } },
    })),
    joints: (
      [
        { side: "left", sign: 1 },
        { side: "right", sign: -1 },
      ] as const
    ).map(({ side, sign }) => ({
      id: `${side}ArmRelease` as const,
      kind: "slider" as const,
      at: {
        part: `arm-${side}`,
        axes: "model" as const,
        facing: { out: { x: sign, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      travel: ENGAGED + LIFTED,
      carries: [
        `arm-${side}`,
        ...STATIONS.flatMap(({ name }) => [
          `arm-post-${side}-${name}`,
          `arm-collar-${side}-${name}`,
        ]),
      ],
      rides: null,
    })),
    sites: [],
  };
}
