import type {
  IAutoMovieRig,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

const still: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };

function box(id: string, mass: number, half: IAutoMovieRigidTransform["position"], centre: IAutoMovieRigidTransform["position"]): IAutoMovieRigLink {
  return {
    id,
    mass: {
      mass, centre,
      moments: {
        x: (mass / 3) * (half.y ** 2 + half.z ** 2),
        y: (mass / 3) * (half.z ** 2 + half.x ** 2),
        z: (mass / 3) * (half.x ** 2 + half.y ** 2),
      },
      products: { x: 0, y: 0, z: 0 },
    },
    solids: [{ kind: "box", id: `${id}-solid`, material: "steel", halfExtents: half, transform: { position: centre, rotation: still } }],
  };
}

function driven(id: string, least: number, most: number, speed: number, moment: number, rest: number = 0): IAutoMovieRigJoint["motion"] {
  return {
    type: "axes",
    axes: [{
      id, motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least, most }, rest,
      speed, acceleration: 40, strength: { raising: { most: moment }, lowering: { most: moment } },
    }],
  };
}

/** A base that slides on two tracks, a turning house without a bound, and three driven hinges. */
export const EXCAVATOR_RIG: IAutoMovieRig = {
  type: "rig",
  id: "excavator",
  location: { file: "rigs.ts", line: 3, column: 1 },
  materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  links: [
    box("base", 6000, { x: 1.2, y: 0.4, z: 1.6 }, { x: 0, y: 0.4, z: 0 }),
    box("house", 9000, { x: 1.2, y: 0.8, z: 1.5 }, { x: 0, y: 0.8, z: -0.6 }),
    box("boom", 1500, { x: 0.2, y: 0.25, z: 2.5 }, { x: 0, y: 0, z: 2.5 }),
    box("stick", 700, { x: 0.15, y: 0.2, z: 1.3 }, { x: 0, y: 0, z: 1.3 }),
    box("bucket", 500, { x: 0.5, y: 0.4, z: 0.4 }, { x: 0, y: 0, z: 0.4 }),
  ],
  joints: [
    {
      id: "slew", parent: "base", child: "house", frame: { position: { x: 0, y: 0.8, z: 0 }, rotation: still },
      motion: {
        type: "axes",
        axes: [{ id: "slew", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0, speed: 60, acceleration: 30 }],
      },
    },
    { id: "boom", parent: "house", child: "boom", frame: { position: { x: 0, y: 0.8, z: 0.9 }, rotation: still }, motion: driven("lift", -65, 45, 25, 400000) },
    { id: "stick", parent: "boom", child: "stick", frame: { position: { x: 0, y: 0, z: 5 }, rotation: still }, motion: driven("lift", 20, 150, 30, 160000, 90) },
    { id: "bucket", parent: "stick", child: "bucket", frame: { position: { x: 0, y: 0, z: 2.6 }, rotation: still }, motion: driven("curl", -40, 130, 60, 90000) },
  ],
  sites: [
    ...[1, -1].map((side) => ({
      id: side > 0 ? "track-left" : "track-right",
      on: {
        type: "link" as const, id: "base",
        frame: { position: { x: side, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
      },
      surface: {
        type: "patch" as const,
        outline: [{ x: -0.25, z: -1.6 }, { x: 0.25, z: -1.6 }, { x: 0.25, z: 1.6 }, { x: -0.25, z: 1.6 }],
      },
      material: "steel",
      holds: { z: { type: "open" as const } },
    })),
    {
      id: "teeth",
      on: { type: "link", id: "bucket", frame: { position: { x: 0, y: 0, z: 0.8 }, rotation: still } },
      surface: { type: "line", points: [{ x: -0.5, y: 0, z: 0 }, { x: 0.5, y: 0, z: 0 }], closed: false, radius: 0 },
      material: "steel",
    },
  ],
  ends: [{
    id: "digging", from: "house", site: "teeth",
    // The boom lies level and the stick hangs from its tip, 2.6 metres to the bucket and 0.8 more to the teeth.
    rest: { position: { x: 0, y: 0.8 - 3.4, z: 0.9 + 5 }, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } },
  }],
};
