import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { CarDimension } from "./CarDimension";
import type { ICarDoorFitting } from "./ICarDoorFitting";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";

/**
 * A front door's outside mirror: a housing on an arm from the leaf's outer
 * face, with its glass on the rear face.
 */
export function declareCarDoorMirror(door: {
  l: ICarLayout;
  role: "driver" | "passenger";
  name: string;
  sign: -1 | 1;

  /** The door's hinge on the cabin floor, on the centre line. */
  hinge: Bind<IAutoMovieModelAnchor>;

  /** The leaf's height above the floor. */
  height: Bind<number>;
}): ICarDoorFitting {
  const { l, role, name, sign, hinge, height } = door;
  const mirror = l.build.doorMirror;
  const housing = `door-mirror-${name}`;
  const glass = `door-mirror-glass-${name}`;
  const arm = `door-mirror-arm-${name}`;
  const at = (outside: number, y: Bind<number>): Bind<IAutoMovieModelAnchor> =>
    shiftCarAnchor(hinge, {
      x: scaled(sign, sum(l.half, outside)),
      y,
      z: -mirror.behind,
    });
  return {
    fixed: [housing, glass, arm],
    parts: [
      {
        id: housing,
        shape: {
          type: "box",
          width: mirror.housing[0],
          height: mirror.housing[1],
          depth: mirror.housing[2],
        },
        ...l.looks.door,
      },
      {
        id: glass,
        shape: {
          type: "box",
          width: mirror.width,
          height: mirror.height,
          depth: mirror.glass,
        },
        ...l.looks.glass,
      },
      {
        // From an eighth of the leaf's thickness inside its outer face into the housing's foot.
        id: arm,
        shape: {
          type: "strut",
          radius: mirror.arm,
          from: at((1 / 2 - 1 / 8) * l.build.door.panel, difference(height, mirror.root)),
          to: at(mirror.outside, sum(height, mirror.housing[1] / 6)),
        },
        ...l.looks.dark,
      },
    ],
    fits: [
      {
        parts: [`door-${name}`, arm],
        depth: (1 / 8) * l.build.door.panel + mirror.arm,
      },
      {
        parts: [housing, arm],
        depth: mirror.housing[1] / 6 + mirror.arm,
      },
    ],
    connections: [
      {
        parent: at(mirror.outside, height),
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
        at: {
          part: glass,
          align: { z: "min" },
          facing: {
            out: { x: 0, y: 0, z: -1 },
            along: { x: -1, y: 0, z: 0 },
          },
        },
        width: mirror.width,
        depth: mirror.height,
      },
    ],
  };
}

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;
