import type { IAutoMovieRig } from "@automovie/interface";

/** A large flat body at rest, whose site `top` faces up. */
export const GROUND_RIG: IAutoMovieRig = {
  type: "rig",
  id: "ground",
  location: { file: "rigs.ts", line: 4, column: 1 },
  materials: [{ id: "earth", friction: 0.9, restitution: 0, compliance: 0, damping: 0 }],
  links: [{
    id: "slab",
    mass: null,
    solids: [{
      kind: "box", id: "slab-solid", material: "earth", halfExtents: { x: 50, y: 0.5, z: 50 },
      transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
  }],
  sites: [{
    id: "top",
    on: { type: "link", id: "slab", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    surface: { type: "patch", outline: [{ x: -50, z: -50 }, { x: 50, z: -50 }, { x: 50, z: 50 }, { x: -50, z: 50 }] },
    material: "earth",
  }],
};
