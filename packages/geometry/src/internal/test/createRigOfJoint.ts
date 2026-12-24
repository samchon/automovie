import type { IAutoMovieResolvedCoordinate, IAutoMovieResolvedRig, IAutoMovieRigJointMotion } from "@automovie/interface";

/** A rig of two links whose one joint has the given motion and coordinates, followed by any channels. */
export function createRigOfJoint(
  motion: IAutoMovieRigJointMotion,
  own: readonly Partial<IAutoMovieResolvedCoordinate>[],
  channels: readonly Partial<IAutoMovieResolvedCoordinate>[] = [],
): IAutoMovieResolvedRig {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const plain = { axis: null, unit: "deg", least: -Infinity, most: Infinity, rest: 0, by: null } as const;
  return {
    rig: {
      type: "rig", id: "rig", location: { file: "rig.ts", line: 1, column: 1 },
      links: ["base", "arm"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [{ id: "joint", parent: "base", child: "arm", frame, motion }],
    },
    digest: "",
    links: [
      { id: "base", parent: -1, last: 1, joint: -1, first: -1, count: 0 },
      { id: "arm", parent: 0, last: 1, joint: 0, first: 0, count: own.length },
    ],
    coordinates: [
      ...own.map((one) => ({ ...plain, of: "joint", link: 1, motion: "turn", ...one }) as const),
      ...channels.map((one) => ({ ...plain, of: "channel", link: -1, motion: "channel", ...one }) as const),
    ],
    sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
  };
}
