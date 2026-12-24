import type {
  IAutoMovieRig,
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

const still: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };
const LEGS: readonly (readonly [name: string, carrier: string, x: number, z: number])[] = [
  ["fore-left", "chest", 0.2, 0.3], ["fore-right", "chest", -0.2, 0.3],
  ["hind-left", "croup", 0.2, -0.3], ["hind-right", "croup", -0.2, -0.3],
];

function turn(id: string, direction: IAutoMovieRigAxis["direction"], least: number, most: number): IAutoMovieRigAxis {
  return { id, motion: "turn", direction, range: { least, most }, rest: 0, stiffness: 60, speed: 500 };
}

function bar(id: string, mass: number, length: number, radius: number): IAutoMovieRigLink {
  const slender: number = (mass * length * length) / 12;
  return {
    id,
    mass: {
      mass, centre: { x: 0, y: -length / 2, z: 0 },
      moments: { x: slender, y: (mass * radius * radius) / 2, z: slender }, products: { x: 0, y: 0, z: 0 },
    },
    solids: [{
      kind: "capsule", id: `${id}-solid`, material: "horn", radius, halfLength: length / 2 - radius,
      transform: { position: { x: 0, y: -length / 2, z: 0 }, rotation: still },
    }],
  };
}

/** Two carriers joined by a divided turn, and four bearing chains of hinges. 480 kilograms. */
export const FOUR_LEGGED_RIG: IAutoMovieRig = {
  type: "rig",
  id: "four-legged",
  location: { file: "rigs.ts", line: 2, column: 1 },
  materials: [{ id: "horn", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
  links: [
    bar("croup", 180, 0.6, 0.28), bar("loin", 40, 0.6, 0.28), bar("chest", 160, 0.6, 0.28),
    ...LEGS.flatMap(([name]) => [bar(`${name}-upper`, 15, 0.5, 0.08), bar(`${name}-lower`, 10, 0.6, 0.05)]),
  ],
  joints: [
    {
      id: "loin", parent: "croup", child: "loin", frame: { position: { x: 0, y: 0, z: 0.5 }, rotation: still },
      motion: { type: "axes", axes: [turn("flex", { x: 1, y: 0, z: 0 }, -10, 15), turn("side", { x: 0, y: 1, z: 0 }, -12, 12)] },
    },
    {
      id: "chest", parent: "loin", child: "chest", frame: { position: { x: 0, y: 0, z: 0.5 }, rotation: still },
      motion: { type: "axes", axes: [turn("flex", { x: 1, y: 0, z: 0 }, -10, 10), turn("side", { x: 0, y: 1, z: 0 }, -8, 8)] },
    },
    ...LEGS.flatMap(([name, carrier, x, z]): readonly IAutoMovieRigJoint[] => [
      {
        id: `${name}-upper`, parent: carrier, child: `${name}-upper`,
        frame: { position: { x, y: -0.5, z }, rotation: still },
        motion: { type: "axes", axes: [turn("swing", { x: 1, y: 0, z: 0 }, -60, 50), turn("out", { x: 0, y: 0, z: 1 }, -10, 10)] },
      },
      {
        id: `${name}-lower`, parent: `${name}-upper`, child: `${name}-lower`,
        frame: { position: { x: 0, y: -0.5, z: 0 }, rotation: still },
        motion: { type: "axes", axes: [turn("bend", { x: 1, y: 0, z: 0 }, carrier === "chest" ? -5 : -110, carrier === "chest" ? 110 : 5)] },
      },
    ]),
  ],
  shares: ["flex", "side"].map((axis) => ({
    id: `back-${axis}`,
    parts: [{ coordinate: { of: "loin", axis }, share: 0.6 }, { coordinate: { of: "chest", axis }, share: 0.4 }],
  })),
  sites: LEGS.map(([name]) => ({
    id: `${name}-hoof`,
    on: {
      type: "link" as const, id: `${name}-lower`,
      frame: { position: { x: 0, y: -0.6, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
    },
    surface: {
      type: "patch" as const,
      outline: [{ x: -0.05, z: -0.06 }, { x: 0.05, z: -0.06 }, { x: 0.05, z: 0.06 }, { x: -0.05, z: 0.06 }],
    },
    material: "horn",
    holds: { turnX: { type: "open" as const } },
  })),
  ends: LEGS.map(([name, carrier, x, z]) => ({
    id: name, from: carrier, site: `${name}-hoof`, cadence: 4,
    rest: { position: { x, y: -1.6, z }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
  })),
  carriers: [
    { link: "croup", ends: ["hind-left", "hind-right"], speed: 14, acceleration: 6, turn: 120 },
    { link: "chest", ends: ["fore-left", "fore-right"], speed: 14, acceleration: 6, turn: 120 },
  ],
};
