import type {
  IAutoMovieQuaternion,
  IAutoMovieRigLink,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * State a small rig of hinges about one direction, with its root at the origin.
 *
 * @param root Id of the root.
 * @param direction Direction about which every hinge bends.
 * @param hung The other links with their places in the parent. One without a greatest bend is rigid.
 */
export function createHumanHingeRig(
  root: string,
  direction: IAutoMovieVector3,
  hung: readonly {
    readonly link: string;
    readonly parent: string;
    /** Metres. */
    readonly at: IAutoMovieVector3;
    /** Degrees, from 0. */
    readonly most?: number;
  }[],
): IAutoMovieSkinRig {
  return {
    rig: {
      type: "rig",
      id: root,
      links: [root, ...hung.map(({ link }) => link)].map(
        (id): IAutoMovieRigLink => ({ id, mass: null, solids: [] }),
      ),
      joints: hung.map(({ link, parent, at, most }) => ({
        id: link,
        parent,
        child: link,
        frame: { position: at, rotation: LEVEL },
        motion: {
          type: "axes",
          axes: most === undefined
            ? []
            : [{ id: "flexion", motion: "turn", direction, range: { least: 0, most }, rest: 0 }],
        },
      })),
    },
    root: { position: { x: 0, y: 0, z: 0 }, rotation: LEVEL },
  };
}

const LEVEL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
