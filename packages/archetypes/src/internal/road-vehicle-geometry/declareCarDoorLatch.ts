import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { CAR_LOOKS } from "./CAR_LOOKS";
import type { CarDimension } from "./CarDimension";
import type { ICarDoorFitting } from "./ICarDoorFitting";
import { shiftCarAnchor } from "./shiftCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

/** The leaf's inner face inside the body's side, metres. */
const PANEL: number = 0.02;

/** The lever's thickness, height and length, metres. */
const LEVER = { thickness: 0.01, height: 0.022, length: 0.09 } as const;

/** The lever's middle below the leaf's top and ahead of its rear edge, metres. */
const DROP: number = 0.18;
const AHEAD: number = 0.6;

/** The stem's place ahead of the lever's middle, near its front end, metres. */
const STEM: number = 0.035;

/** The cup's outer radius, its bore and the stem's radius, metres. */
const CUP = { outer: 0.012, bore: 0.0055, stem: 0.0045 } as const;

/** The stem's foot off the panel at rest, metres. */
const FOOT: number = 0.004;

/** Length of the stem that the pulled lever leaves in its cup, metres. */
const HELD: number = 0.006;

/** The lever's middle off the cup's mouth at rest, metres. */
const OFF: number = 0.009;

/**
 * A door's inside latch: a lever along the door on a stem that slides in a cup
 * on the panel. The fingers go behind the lever and pull it into the cabin.
 */
export function declareCarDoorLatch(door: {
  role: "driver" | "passenger" | "rearLeft" | "rearRight";
  name: string;
  sign: -1 | 1;

  /** The door's rear edge on the cabin floor, on the centre line. */
  end: Bind<IAutoMovieModelAnchor>;

  /** Half the body's width. */
  half: Bind<number>;

  /** The leaf's height above the floor. */
  height: Bind<number>;

  /** How far the lever is pulled. */
  pull: Bind<number>;
}): ICarDoorFitting {
  const { role, name, sign, end, half, height, pull } = door;
  // The cup is as deep as the stem goes out of it and stays in it.
  const depth = sum(pull, FOOT + HELD);
  const stand = sum(depth, OFF);
  const lever = `door-latch-${name}`;
  const stem = `door-latch-stem-${name}`;
  const cup = `door-latch-cup-${name}`;
  const at = (inside: Bind<number>, z: number): Bind<IAutoMovieModelAnchor> =>
    shiftCarAnchor(end, {
      x: scaled(sign, difference(difference(half, PANEL), inside)),
      y: difference(height, DROP),
      z,
    });
  return {
    fixed: [cup],
    parts: [
      {
        id: lever,
        shape: {
          type: "box",
          width: LEVER.thickness,
          height: LEVER.height,
          depth: LEVER.length,
        },
        ...CAR_LOOKS.metal,
      },
      {
        id: stem,
        shape: {
          type: "strut",
          radius: CUP.stem,
          from: at(FOOT, AHEAD + STEM),
          to: at(stand, AHEAD + STEM),
        },
        ...CAR_LOOKS.metal,
      },
      {
        id: cup,
        shape: {
          type: "tube",
          segments: 24,
          radii: "face",
          stations: [0, depth].map((y) => ({
            y,
            outer: CUP.outer,
            inner: CUP.bore,
          })),
        },
        ...CAR_LOOKS.dark,
      },
    ],
    connections: [
      { parent: at(stand, AHEAD), child: { part: lever } },
      {
        parent: { ...at(0, AHEAD + STEM), turn: { z: 90 * sign } },
        child: { part: cup, align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: `${role}InteriorDoorLatch`,
        kind: "trigger",
        at: {
          part: lever,
          align: { x: sign > 0 ? "max" : "min" },
          facing: { out: { x: sign, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: [lever, stem],
        rides: `${role}Door`,
        travel: pull,
      },
    ],
    sites: [],
  };
}
