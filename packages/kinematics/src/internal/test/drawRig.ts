import type { IAutoMovieRig, IAutoMovieRigFreedom, IAutoMovieRigJoint, IAutoMovieRigLink } from "@automovie/interface";

/**
 * A rig of links that only have a place in the tree: link `n` hangs on link
 * `parents[n]` by one hinge `j<n>`, and -1 makes a root.
 */
export function drawRig(parents: readonly number[], freedom: (link: number) => Partial<IAutoMovieRigFreedom> = () => ({})): IAutoMovieRig {
  return {
    type: "rig", id: "drawn", location: { file: "drawn.ts", line: 1, column: 1 },
    links: parents.map((_, link): IAutoMovieRigLink => ({ id: `l${link}`, mass: null, solids: [] })),
    joints: parents.flatMap((parent, link): readonly IAutoMovieRigJoint[] => (parent < 0 ? [] : [{
      id: `j${link}`, parent: `l${parent}`, child: `l${link}`,
      frame: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -40, most: 40 }, rest: 0, ...freedom(link) }] },
    }])),
  };
}
