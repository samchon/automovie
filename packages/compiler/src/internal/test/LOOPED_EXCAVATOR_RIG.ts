import type {
  IAutoMovieQuaternion,
  IAutoMovieRig,
  IAutoMovieRigCouplingLoop,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigSite,
  IAutoMovieRigSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

const LEVEL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
/** Lay `+Y` along `+X`. */
const ASIDE: IAutoMovieQuaternion = { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 };
/** Lay `+Y` along `+Z`. */
const AHEAD: IAutoMovieQuaternion = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
const OVER: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };

const at = (y: number, z: number, x: number = 0): IAutoMovieVector3 => ({ x, y, z });

/** A steel box that weighs evenly. */
function body(id: string, mass: number, centre: IAutoMovieVector3, size: IAutoMovieVector3): IAutoMovieRigLink {
  const { x, y, z } = size;
  return {
    id,
    mass: {
      mass, centre, products: ORIGIN,
      moments: { x: (mass * (y ** 2 + z ** 2)) / 12, y: (mass * (z ** 2 + x ** 2)) / 12, z: (mass * (x ** 2 + y ** 2)) / 12 },
    },
    solids: [{
      kind: "box", id: `${id}Box`, material: "steel", halfExtents: { x: x / 2, y: y / 2, z: z / 2 },
      transform: { position: centre, rotation: LEVEL },
    }],
  };
}

/** A link whose mass is stated with that of the link that carries it. */
function light(id: string): IAutoMovieRigLink {
  return { id, mass: { mass: 0, centre: ORIGIN, moments: ORIGIN, products: ORIGIN }, solids: [] };
}

function wheel(id: string): IAutoMovieRigLink {
  return { ...light(id), solids: [{
    kind: "cylinder", id: `${id}Tyre`, material: "track", radius: 0.317, halfLength: 0.3, transform: { position: ORIGIN, rotation: ASIDE },
  }] };
}

type Stated = Pick<IAutoMovieRigFreedom, "speed" | "strength" | "acceleration">;

/** A pin across the machine. Greater values turn forward up. */
function pin(
  child: string, parent: string, position: IAutoMovieVector3, range: readonly [number, number] | null, rest: number, stated: Stated = {},
): IAutoMovieRigJoint {
  return {
    id: child, parent, child, frame: { position, rotation: LEVEL },
    motion: { type: "axes", axes: [{
      id: "turn", motion: "turn", direction: { x: -1, y: 0, z: 0 }, rest,
      range: range === null ? null : { least: range[0], most: range[1] }, ...stated,
    }] },
  };
}

/** A rod that leaves its barrel by at most its stroke. */
function rod(child: string, parent: string, shut: number, stroke: number, rest: number, speed: number, raising: number): IAutoMovieRigJoint {
  return {
    id: child, parent, child, frame: { position: at(0, shut), rotation: LEVEL },
    motion: { type: "axes", axes: [{
      id: "slide", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: 0, most: stroke }, rest, speed,
      strength: { raising: { most: raising }, lowering: { most: raising / 2 } },
    }] },
  };
}

function roller(id: string, x: number, z: number, driven: boolean): IAutoMovieRigJoint {
  return {
    id, parent: "base", child: id, frame: { position: at(0.317, z, x), rotation: LEVEL },
    motion: { type: "axes", axes: [{
      id: "turn", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0,
      ...(driven ? { speed: 281, strength: { raising: { most: 28_200 }, lowering: { most: 28_200 } } } : {}),
    }] },
  };
}

function site(
  id: string, link: string, position: IAutoMovieVector3, rotation: IAutoMovieQuaternion = LEVEL,
  surface: IAutoMovieRigSurface = { type: "point" }, given: Partial<IAutoMovieRigSite> = {},
): IAutoMovieRigSite {
  return { id, on: { type: "link", id: link, frame: { position, rotation } }, surface, material: "steel", ...given };
}

/** All pins are parallel, so two rows close a loop and four are met already. */
function closes(id: string, a: string, b: string): IAutoMovieRigCouplingLoop {
  const open = { type: "open" } as const;
  return { type: "loop", id, a, b, hold: { x: open, turnX: open, turnY: open, turnZ: open } };
}

function patch(wide: number, long: number): IAutoMovieRigSurface {
  return { type: "patch", outline: [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, z]) => ({ x: (x! * wide) / 2, z: (z! * long) / 2 })) };
}

const EDGE: IAutoMovieRigSurface = { type: "line", points: [{ x: -0.5, y: 0, z: 0 }, { x: 0.5, y: 0, z: 0 }], closed: false, radius: 0 };
const WHEELS: readonly string[] = ["leftFront", "leftRear", "rightFront", "rightRear"];
const opposite = (id: string): string => id.startsWith("left") ? id.replace("left", "right") : id.replace("right", "left");

/**
 * An excavator of 21.7 t whose cylinders and bucket linkage close loops.
 *
 * Its pins were fitted to the published reach, digging depth, cutting height, dumping
 * height and strokes of one machine. The division of the mass between tracks and house,
 * the places of the pins on circles that a stroke leaves free, the boxes and the ratio of
 * a rod to its bore are test data. The mass of the cylinders is stated with the links that
 * carry them.
 *
 * Every link lies level toward `+Z` when all turns are 0.
 */
export const LOOPED_EXCAVATOR_RIG: IAutoMovieRig = {
  type: "rig", id: "excavator", location: { file: "excavator.ts", line: 1, column: 1 },
  materials: [{ id: "steel", friction: 0.6 }, { id: "track", friction: 0.84 }],
  links: [
    body("base", 8_000, at(0.5, 0), { x: 2.99, y: 0.9, z: 4.46 }),
    body("house", 9_839, at(0.9, -1.2), { x: 2.5, y: 1.9, z: 4.3 }),
    body("boom", 1_885, at(0.45, 2.85), { x: 0.67, y: 0.6, z: 5.91 }),
    body("stick", 1_073, at(0.1, 1), { x: 0.44, y: 0.5, z: 3.91 }),
    body("bucket", 860, at(0, 0.6), { x: 1, y: 1, z: 1.2 }),
    ...["boomBarrel", "boomRod", "stickBarrel", "stickRod", "bucketBarrel", "bucketRod", "rocker", "coupler"].map(light),
    ...WHEELS.map(wheel),
  ],
  joints: [
    {
      id: "slew", parent: "base", child: "house", frame: { position: at(1.011, 0), rotation: LEVEL },
      motion: { type: "axes", axes: [{
        id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0, speed: 69, acceleration: 25.4,
        strength: { raising: { most: 77_100 }, lowering: { most: 77_100 } },
      }] },
    },
    pin("boom", "house", at(0.794, 0), [-46.8, 55.5], 20),
    pin("stick", "boom", at(0, 5.7), [-148.2, -21.5], -80),
    pin("bucket", "stick", at(0, 2.9), [-146.5, 28.5], -60),
    pin("boomBarrel", "house", at(0.057, 0.311), null, 58),
    rod("boomRod", "boomBarrel", 1.871, 1.235, 0.811, 0.272, 841_800),
    pin("stickBarrel", "boom", at(0.7, 2.989), null, 0),
    rod("stickRod", "stickBarrel", 2.085, 1.54, 0.828, 0.466, 491_000),
    pin("bucketBarrel", "stick", at(0.722, 0.528), null, 0),
    rod("bucketRod", "bucketBarrel", 1.774, 1.065, 0.763, 0.295, 387_900),
    pin("rocker", "stick", at(0.006, 2.679), null, 50),
    pin("coupler", "rocker", at(0, 0.58), null, -60),
    roller("leftFront", 1.195, 1.83, false),
    roller("leftRear", 1.195, -1.83, true),
    roller("rightFront", -1.195, 1.83, false),
    roller("rightRear", -1.195, -1.83, true),
  ],
  couplings: [
    closes("boomCloses", "boomRod", "boomPin"),
    closes("stickCloses", "stickRod", "stickEar"),
    closes("bucketDrives", "bucketRod", "rockerTip"),
    closes("bucketCloses", "couplerTip", "bucketEar"),
    ...["left", "right"].map((side) => ({
      type: "sum", id: `${side}Track`, range: { least: 0, most: 0 },
      terms: [{ coordinate: { of: `${side}Front` }, factor: 1 }, { coordinate: { of: `${side}Rear` }, factor: -1 }],
    } as const)),
  ],
  sites: [
    site("boomPin", "boom", at(0, 2.6)),
    site("stickEar", "stick", at(0.344, -0.81)),
    site("rockerTip", "rocker", at(0, 0.58)),
    site("couplerTip", "coupler", at(0, 0.498)),
    site("bucketEar", "bucket", at(0.558, 0.14)),
    site("edge", "bucket", at(0, 1.528), AHEAD, EDGE),
    site("heel", "bucket", at(-0.45, 0.6), OVER, patch(1, 0.8)),
    site("eye", "bucket", at(0.558, 0.14), LEVEL, { type: "point" }, {
      holds: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
    }),
    site("cradle", "bucket", at(0.1, 0.9), LEVEL, EDGE),
    site("leftShoe", "base", at(0, 0, 1.195), OVER, patch(0.6, 3.66), { material: "track" }),
    site("rightShoe", "base", at(0, 0, -1.195), OVER, patch(0.6, 3.66), { material: "track" }),
    ...WHEELS.map((id) => site(`${id}Roll`, id, ORIGIN, LEVEL, { type: "solid", solid: `${id}Tyre` }, {
      material: "track", rolls: { x: 1, y: 0, z: 0 },
    })),
  ],
  ends: [
    // Where the turns 20, -80 and -60 put the teeth, looking down and back by 120 degrees.
    { id: "tool", from: "base", site: "edge", rest: { position: at(-0.08, 6.042), rotation: { x: Math.sin((7 * Math.PI) / 12), y: 0, z: 0, w: Math.cos((7 * Math.PI) / 12) } } },
    { id: "leftDrive", from: "base", site: "leftFrontRoll", rest: { position: at(0.317, 1.83, 1.195), rotation: LEVEL } },
    { id: "rightDrive", from: "base", site: "rightFrontRoll", rest: { position: at(0.317, 1.83, -1.195), rotation: LEVEL } },
  ],
  carriers: [{ link: "base", ends: ["leftDrive", "rightDrive"], speed: 1.556 }],
  symmetries: [{
    id: "sides", map: { type: "mirror", point: ORIGIN, normal: { x: 1, y: 0, z: 0 } },
    parts: [...WHEELS, ...WHEELS.map((id) => `${id}Roll`), "leftShoe", "rightShoe", "leftDrive", "rightDrive"].map((from) => ({ from, to: opposite(from) })),
    values: [{ coordinate: { of: "slew" }, factor: -1, offset: 0 }],
  }],
};
