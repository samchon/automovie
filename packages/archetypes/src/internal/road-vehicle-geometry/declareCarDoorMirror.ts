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

/** The housing's width, height and depth, metres. */
const HOUSING = [0.16, 0.12, 0.07] as const;

/** The glass's width, height and thickness, metres. */
const GLASS = { width: 0.145, height: 0.105, thickness: 0.004 } as const;

/** The housing's middle outside the body's side, metres. */
const OUTSIDE: number = 0.14;

/** The mirror's station behind the door's hinge, metres. */
const BEHIND: number = 0.12;

/** The arm's root below the leaf's top, clear of the sliding glass, metres. */
const ROOT: number = 0.03;

/**
 * A front door's outside mirror: a housing on an arm from the leaf's outer
 * face, with its glass on the rear face.
 */
export function declareCarDoorMirror(door: {
  role: "driver" | "passenger";
  name: string;
  sign: -1 | 1;

  /** The door's hinge on the cabin floor, on the centre line. */
  hinge: Bind<IAutoMovieModelAnchor>;

  /** Half the body's width. */
  half: Bind<number>;

  /** The leaf's height above the floor. */
  height: Bind<number>;
}): ICarDoorFitting {
  const { role, name, sign, hinge, half, height } = door;
  const housing = `door-mirror-${name}`;
  const glass = `door-mirror-glass-${name}`;
  const arm = `door-mirror-arm-${name}`;
  const at = (outside: number, y: Bind<number>): Bind<IAutoMovieModelAnchor> =>
    shiftCarAnchor(hinge, {
      x: scaled(sign, sum(half, outside)),
      y,
      z: -BEHIND,
    });
  return {
    fixed: [housing, glass, arm],
    parts: [
      {
        id: housing,
        shape: {
          type: "box",
          width: HOUSING[0],
          height: HOUSING[1],
          depth: HOUSING[2],
        },
        ...CAR_LOOKS.door,
      },
      {
        id: glass,
        shape: {
          type: "box",
          width: GLASS.width,
          height: GLASS.height,
          depth: GLASS.thickness,
        },
        ...CAR_LOOKS.glass,
      },
      {
        // From the leaf's outer face into the housing's foot.
        id: arm,
        shape: {
          type: "strut",
          radius: 0.015,
          from: at(0.015, difference(height, ROOT)),
          to: at(OUTSIDE, sum(height, 0.02)),
        },
        ...CAR_LOOKS.dark,
      },
    ],
    connections: [
      {
        parent: at(OUTSIDE, height),
        child: { part: housing, align: { y: "min" } },
      },
      {
        parent: { part: housing, align: { z: "min" } },
        child: { part: glass, align: { z: "max" } },
      },
    ],
    joints: [],
    sites: [
      {
        id: `${role}SideMirror`,
        kind: "surface",
        at: {
          part: glass,
          align: { z: "min" },
          facing: {
            out: { x: 0, y: 0, z: -1 },
            along: { x: -1, y: 0, z: 0 },
          },
        },
        width: GLASS.width,
        depth: GLASS.height,
      },
    ],
  };
}
