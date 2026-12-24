import type {
  IAutoMovieRig,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

const still: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };

function joint(
  parent: string,
  child: string,
  position: IAutoMovieRigidTransform["position"],
  motion: IAutoMovieRigJoint["motion"],
): IAutoMovieRigJoint {
  return { id: child, parent, child, frame: { position, rotation: still }, motion };
}

function ball(swing: number, twist: number): IAutoMovieRigJoint["motion"] {
  return {
    type: "ball",
    axis: { x: 0, y: -1, z: 0 },
    side: { x: 1, y: 0, z: 0 },
    x: { range: { least: -swing, most: swing }, rest: 0, stiffness: 20 },
    y: { range: { least: -swing / 2, most: swing / 2 }, rest: 0, stiffness: 20 },
    twist: { range: { least: -twist, most: twist }, rest: 0, stiffness: 10 },
  };
}

function hinge(least: number, most: number): IAutoMovieRigJoint["motion"] {
  return {
    type: "axes",
    axes: [{
      id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 },
      range: { least, most }, rest: 0, stiffness: 15, speed: 600,
      strength: {
        raising: { most: 180, bySpeed: [{ at: 0, factor: 1 }, { at: 700, factor: 0 }] },
        lowering: { most: 120, bySpeed: [{ at: 0, factor: 1 }, { at: 700, factor: 0 }] },
      },
    }],
  };
}

function link(id: string, mass: number, length: number, radius: number): IAutoMovieRigLink {
  const slender: number = (mass * length * length) / 12;
  return {
    id,
    mass: {
      mass, centre: { x: 0, y: -length / 2, z: 0 },
      moments: { x: slender, y: (mass * radius * radius) / 2, z: slender }, products: { x: 0, y: 0, z: 0 },
    },
    solids: [{
      kind: "capsule", id: `${id}-solid`, material: "skin", radius, halfLength: length / 2 - radius,
      transform: { position: { x: 0, y: -length / 2, z: 0 }, rotation: still },
    }],
  };
}

/** Two bearing chains of a ball, a hinge and a ball, and one free chain. 72 kilograms. */
export const TWO_LEGGED_RIG: IAutoMovieRig = {
  type: "rig",
  id: "two-legged",
  location: { file: "rigs.ts", line: 1, column: 1 },
  materials: [{ id: "skin", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
  links: [
    link("pelvis", 38, 0.5, 0.14),
    ...["left", "right"].flatMap((side) => [
      link(`${side}-thigh`, 9, 0.42, 0.07),
      link(`${side}-shank`, 4, 0.42, 0.05),
      link(`${side}-foot`, 1, 0.12, 0.04),
    ]),
    link("upper-arm", 3, 0.3, 0.05),
    link("forearm", 3, 0.3, 0.04),
  ],
  joints: [
    ...["left", "right"].flatMap((side) => {
      const x: number = side === "left" ? 0.1 : -0.1;
      return [
        joint("pelvis", `${side}-thigh`, { x, y: -0.5, z: 0 }, ball(110, 40)),
        joint(`${side}-thigh`, `${side}-shank`, { x: 0, y: -0.42, z: 0 }, hinge(0, 150)),
        joint(`${side}-shank`, `${side}-foot`, { x: 0, y: -0.42, z: 0 }, ball(45, 20)),
      ];
    }),
    joint("pelvis", "upper-arm", { x: -0.2, y: 0, z: 0 }, ball(160, 80)),
    joint("upper-arm", "forearm", { x: 0, y: -0.3, z: 0 }, hinge(-150, 0)),
  ],
  sites: [
    ...["left", "right"].map((side) => ({
      id: `${side}-sole`,
      on: {
        type: "link" as const, id: `${side}-foot`,
        frame: { position: { x: 0, y: -0.08, z: 0.05 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
      },
      surface: {
        type: "patch" as const,
        outline: [{ x: -0.04, z: -0.15 }, { x: 0.04, z: -0.15 }, { x: 0.04, z: 0.1 }, { x: -0.04, z: 0.1 }],
      },
      material: "skin",
    })),
    {
      id: "palm",
      on: { type: "link", id: "forearm", frame: { position: { x: 0, y: -0.3, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } },
      surface: { type: "point" },
      material: "skin",
    },
  ],
  ends: [
    ...["left", "right"].map((side) => ({
      id: `${side}-leg`, from: "pelvis", site: `${side}-sole`, cadence: 3,
      rest: {
        position: { x: side === "left" ? 0.1 : -0.1, y: -1.42, z: 0.05 },
        rotation: { x: 1, y: 0, z: 0, w: 0 },
      },
      bend: { type: "travel" as const, joint: `${side}-shank`, direction: { x: 0, y: 0, z: 1 } },
    })),
    {
      id: "arm", from: "pelvis", site: "palm",
      rest: { position: { x: -0.2, y: -0.6, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
    },
  ],
  carriers: [{ link: "pelvis", ends: ["left-leg", "right-leg"], speed: 9, acceleration: 6, turn: 400, power: 1200 }],
  symmetries: [{
    id: "other-side",
    map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
    parts: ["thigh", "shank", "foot", "sole", "leg"].flatMap((part) => [
      { from: `left-${part}`, to: `right-${part}` }, { from: `right-${part}`, to: `left-${part}` },
    ]),
    values: ["thigh", "foot"].flatMap((part) => ["left", "right"].flatMap((side) => [
      { coordinate: { of: `${side}-${part}`, axis: "y" }, factor: -1, offset: 0 },
      { coordinate: { of: `${side}-${part}`, axis: "twist" }, factor: -1, offset: 0 },
    ])),
  }],
};
