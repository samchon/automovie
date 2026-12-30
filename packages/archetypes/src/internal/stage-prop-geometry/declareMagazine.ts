import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { MAGAZINE_BUILD } from "./MAGAZINE_BUILD";
import { MAGAZINE_COLORS } from "./MAGAZINE_COLORS";

/**
 * A hollow box upright on its base plate, two lips over its open top and a
 * follower between them, under an inert round where it is full. Before the lips the
 * box is open to the front, where the topmost round leaves. The box bends
 * forward to its base by `curve`, and the follower goes down along the slope of its
 * upper half, with the round on it.
 */
export function declareMagazine(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeMagazine.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeMagazine.Affordance, Dimension> {
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const mass = quantity<Dimension>("mass");
  const wall = quantity<Dimension>("wall");
  const plate = quantity<Dimension>("basePlate");
  const curve = quantity<Dimension>("curve");
  const upper = quantity<Dimension>("upperCurve");
  const lip = quantity<Dimension>("lip");
  const lipLength = quantity<Dimension>("lipLength");
  const front = quantity<Dimension>("front");
  const follower = quantity<Dimension>("follower");
  const drop = quantity<Dimension>("followerDrop");
  const round = scaled(0.5, quantity<Dimension>("roundDiameter"));
  const nose = quantity<Dimension>("noseLength");
  const tip = scaled(0.5, quantity<Dimension>("tipDiameter"));
  const roundLength = quantity<Dimension>("roundLength");
  const { loaded = false } = params;
  const { nose: ogive } = { ...MAGAZINE_BUILD, ...params.build };
  const colors = { ...MAGAZINE_COLORS, ...params.colors };
  /** Front to back, the same at every height. */
  const deep = difference(quantity<Dimension>("depth"), curve);
  const half = {
    x: difference(scaled(0.5, width), quantity<Dimension>("flange")),
    z: scaled(0.5, deep),
  };
  /** The walls end below the lips. */
  const rim = difference(length, wall);
  const top = scaled(-0.5, curve);
  const foot = scaled(0.5, curve);
  /** The box at a height, its middle at a place along `Z`; `cut` inside its walls. */
  const section = (y: Length, at: Length, cut: boolean): Point[] => {
    const x = cut ? difference(half.x, wall) : half.x;
    const z = cut ? difference(half.z, wall) : half.z;
    return [
      { x: scaled(-1, x), y, z: difference(at, z) },
      { x, y, z: difference(at, z) },
      { x, y, z: sum(at, z) },
      { x: scaled(-1, x), y, z: sum(at, z) },
    ];
  };
  const waist = scaled(0.5, length);
  /** Where the upper half ends its bend and the lower takes the rest. */
  const bent = sum(top, upper);
  /** The bend's place at a depth below the rim, on the upper half's slope. */
  const bend = (depth: Length): Length =>
    sum(top, {
      operator: "/",
      left: { operator: "*", left: depth, right: upper },
      right: difference(rim, waist),
    });
  /** Up to here the box has its front wall. */
  const brim = difference(rim, front);
  const rows = [
    [plate, foot],
    [waist, bent],
    [brim, bend(front)],
  ] as const;
  /** What stands over the follower: the drop, and a full magazine's round. */
  const over: Length = loaded ? sum(drop, scaled(2, round)) : drop;
  /** The follower at a depth below the rim, filling the box between its walls. */
  const slice = (depth: Length): Point[] =>
    section(difference(rim, depth), bend(depth), true);
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "body",
      color: colors.shell,
      shape: {
        type: "loft",
        closed: true,
        outer: rows.map(([y, at]) => section(y, at, false)),
        inner: rows.map(([y, at]) => section(y, at, true)),
      },
    },
    {
      id: "basePlate",
      color: colors.shell,
      shape: { type: "box", width, height: plate, depth: deep },
    },
    {
      id: "follower",
      color: colors.follower,
      // A full magazine presses it down by its topmost round.
      shape: { type: "loft", outer: [slice(sum(over, follower)), slice(over)] },
    },
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null }, child: { part: "body" } },
    {
      parent: { part: null, offset: { z: foot } },
      child: { part: "basePlate", align: { y: "min" } },
    },
    { parent: { part: null }, child: { part: "follower" } },
  ];
  parts.push({
    id: "backWall",
    color: colors.shell,
    shape: {
      type: "box",
      width: scaled(2, difference(half.x, wall)),
      height: front,
      depth: wall,
    },
  });
  connections.push({
    parent: {
      part: null,
      offset: { y: brim, z: difference(top, half.z) },
    },
    child: { part: "backWall", align: { y: "min", z: "min" } },
  });
  for (const [id, wallId, side] of [
    ["leftLip", "leftWall", 1],
    ["rightLip", "rightWall", -1],
  ] as const) {
    parts.push({
      id: wallId,
      color: colors.shell,
      shape: { type: "box", width: wall, height: front, depth: lipLength },
    });
    connections.push({
      parent: {
        part: null,
        offset: {
          x: scaled(side, difference(half.x, scaled(0.5, wall))),
          y: brim,
          z: difference(top, half.z),
        },
      },
      child: { part: wallId, align: { y: "min", z: "min" } },
    });
    parts.push({
      id,
      color: colors.shell,
      shape: {
        type: "box",
        width: sum(wall, lip),
        height: wall,
        depth: lipLength,
      },
    });
    connections.push({
      parent: {
        part: null,
        offset: {
          x: scaled(side, difference(half.x, scaled(0.5, sum(wall, lip)))),
          y: rim,
          z: difference(top, half.z),
        },
      },
      child: { part: id, align: { y: "min", z: "min" } },
    });
  }
  if (loaded) {
    parts.push({
      id: "round",
      color: colors.round,
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: round },
          { y: difference(roundLength, nose), outer: round },
          {
            y: difference(roundLength, scaled(difference<Dimension>(1, ogive.along), nose)),
            outer: sum(
              scaled(ogive.closed, tip),
              scaled(difference<Dimension>(1, ogive.closed), round),
            ),
          },
          { y: roundLength, outer: tip },
        ],
      },
    });
    connections.push({
      parent: {
        part: null,
        offset: {
          y: difference(rim, sum(drop, round)),
          // The rear wall leans forward downwards: it meets the case's foot.
          z: sum(difference(bend(over), half.z), wall),
        },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      child: { part: "round" },
    });
  }
  return {
    type: "model",
    location: params.location,
    id: params.id ?? `${params.kind}Magazine`,
    name: `${params.kind} magazine`,
    draw,
    parts,
    connections,
    joints: [
      {
        id: "follower",
        kind: "slider",
        at: {
          part: "follower",
          axes: "model",
          facing: {
            out: { x: 1, y: 0, z: 0 },
            along: { x: 0, y: difference(waist, rim), z: upper },
          },
        },
        // Until its foot is where the box takes the rest of its bend.
        travel: difference(rim, sum(sum(over, follower), waist)),
        carries: loaded ? ["follower", "round"] : ["follower"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "column",
        at: {
          part: "follower",
          align: { y: "max", z: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "feed",
        at: { part: null, offset: { y: length, z: top } },
      },
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: scaled(0.5, length), z: bent },
          facing: {
            out: { x: -1, y: 0, z: 0 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        aperture: scaled(2, half.x),
        length: difference(length, plate),
      },
      {
        id: "rest",
        at: {
          part: "basePlate",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
        width,
        depth: deep,
      },
    ]),
    relations: loaded
      ? [
          {
            type: "apart",
            things: ["round"],
            from: ["leftLip", "rightLip", "leftWall", "rightWall", "backWall", "follower", "body"],
          },
        ]
      : [],
    physics: {
      mass: loaded ? sum(mass, quantity<Dimension>("rounds")) : mass,
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Dimension = AutoMovieArchetypeMagazine.Dimension;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, Dimension>;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
