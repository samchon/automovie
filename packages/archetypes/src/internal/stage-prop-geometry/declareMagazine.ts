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

type Dimension = AutoMovieArchetypeMagazine.Dimension;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, Dimension>;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

const SHELL = "#2c2f33";

/**
 * A hollow box upright on its base plate, two lips over its open top and a
 * follower between them, under an inert round where it is full. The box bends
 * forward to its base by `curve`.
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
  const lip = quantity<Dimension>("lip");
  const lipLength = quantity<Dimension>("lipLength");
  const follower = quantity<Dimension>("follower");
  const drop = quantity<Dimension>("followerDrop");
  const round = scaled(0.5, quantity<Dimension>("roundDiameter"));
  const nose = quantity<Dimension>("noseLength");
  const roundLength = quantity<Dimension>("roundLength");
  const { loaded = false } = params;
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
  /** The box at a height, `share` of the bend forward of its middle. */
  const section = (y: Length, share: number, cut: boolean): Point[] => {
    const x = cut ? difference(half.x, wall) : half.x;
    const z = cut ? difference(half.z, wall) : half.z;
    const at = scaled(share, curve);
    return [
      { x: scaled(-1, x), y, z: difference(at, z) },
      { x, y, z: difference(at, z) },
      { x, y, z: sum(at, z) },
      { x: scaled(-1, x), y, z: sum(at, z) },
    ];
  };
  // Authored: the upper half bends by a quarter of the curve, the lower by the rest.
  const rows = [
    [plate, 0.5],
    [scaled(0.5, length), -0.25],
    [rim, -0.5],
  ] as const;
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "body",
      color: SHELL,
      shape: {
        type: "loft",
        closed: true,
        outer: rows.map(([y, share]) => section(y, share, false)),
        inner: rows.map(([y, share]) => section(y, share, true)),
      },
    },
    {
      id: "basePlate",
      color: SHELL,
      shape: { type: "box", width, height: plate, depth: deep },
    },
    {
      id: "follower",
      color: "#5b6470",
      shape: {
        type: "box",
        width: scaled(2, difference(half.x, wall)),
        height: follower,
        depth: difference(deep, scaled(2, wall)),
      },
    },
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null }, child: { part: "body" } },
    {
      parent: { part: null, offset: { z: foot } },
      child: { part: "basePlate", align: { y: "min" } },
    },
    {
      // A full magazine presses it down by its topmost round.
      parent: {
        part: null,
        offset: {
          y: difference(rim, loaded ? sum(drop, scaled(2, round)) : drop),
          z: top,
        },
      },
      child: { part: "follower", align: { y: "max" } },
    },
  ];
  for (const [id, side] of [
    ["leftLip", 1],
    ["rightLip", -1],
  ] as const) {
    parts.push({
      id,
      color: SHELL,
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
      color: "#c9a24a",
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: round },
          { y: difference(roundLength, nose), outer: round },
          { y: difference(roundLength, scaled(0.4, nose)), outer: scaled(0.75, round) },
          { y: roundLength, outer: scaled(0.2, round) },
        ],
        segments: 16,
      },
    });
    connections.push({
      parent: {
        part: null,
        offset: {
          y: difference(rim, sum(drop, round)),
          z: sum(difference(top, half.z), wall),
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
    sites: [
      {
        id: "feed",
        kind: "socket",
        at: { part: null, offset: { y: length, z: top } },
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: scaled(0.5, length), z: scaled(-0.25, curve) },
          facing: {
            out: { x: -1, y: 0, z: 0 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "power",
        aperture: scaled(2, half.x),
        length: difference(length, plate),
      },
      {
        id: "base",
        kind: "surface",
        at: {
          part: "basePlate",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
        width,
        depth: deep,
      },
    ],
    relations: loaded
      ? [{ type: "apart", things: ["round"], from: ["leftLip", "rightLip", "follower", "body"] }]
      : [],
    physics: {
      mass: loaded ? sum(mass, quantity<Dimension>("rounds")) : mass,
      material: "composite",
      acoustic: "metal",
    },
  };
}
