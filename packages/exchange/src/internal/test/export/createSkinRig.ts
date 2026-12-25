import type {
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";

/**
 * A rig of links without turn, each with the link that it hangs on and its place there. The
 * first link without a parent is the root, whose place is that of the rig in the model.
 */
export function createSkinRig(
  rows: readonly (readonly [link: string, parent: string | null, x: number, y?: number, z?: number])[],
): IAutoMovieSkinRig {
  const place = (x: number, y: number = 0, z: number = 0): IAutoMovieRigidTransform => ({
    position: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  });
  const root = rows.find(([, parent]) => parent === null);
  return {
    root: root ? place(root[2], root[3], root[4]) : place(0),
    rig: {
      type: "rig",
      id: "rig",
      links: rows.map(([id]): IAutoMovieRigLink => ({ id, mass: null, solids: [] })),
      joints: rows.flatMap(([child, parent, x, y, z]): IAutoMovieRigJoint[] => parent === null
        ? []
        : [{ id: child, parent, child, frame: place(x, y, z), motion: { type: "axes", axes: [] } }]),
    },
  };
}
