import type { IAutoMovieCompilerLocation, IAutoMovieQuaternion, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";

/** Metres from the middle of the floor to its edges, beyond every scene, and its thickness. */
const REACH: number = 1000;
const THICKNESS: number = 1;

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const LEVEL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** The level floor on which a composition stands: its site `top` lies at the origin of the world. */
export function stagedGround(location: IAutoMovieCompilerLocation): IAutoMovieStagingBody {
  return {
    id: stagedGround.ID, location, fixed: true,
    start: { in: { type: "world" }, place: { position: ORIGIN, rotation: LEVEL } },
    rig: {
      type: "rig", id: stagedGround.ID, location,
      // A dry shoe on wood or concrete.
      materials: [{ id: "floor", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
      links: [{
        id: "slab", mass: null,
        solids: [{
          kind: "box", id: "hull", material: "floor", halfExtents: { x: REACH, y: THICKNESS / 2, z: REACH },
          transform: { position: { x: 0, y: -THICKNESS / 2, z: 0 }, rotation: LEVEL },
        }],
      }],
      sites: [{
        id: "top", material: "floor", on: { type: "link", id: "slab", frame: { position: ORIGIN, rotation: LEVEL } },
        surface: { type: "patch", outline: [{ x: -REACH, z: -REACH }, { x: REACH, z: -REACH }, { x: REACH, z: REACH }, { x: -REACH, z: REACH }] },
      }],
    },
  };
}
export namespace stagedGround {
  /** The id by which statements name it. */
  export const ID: string = "ground";
}
