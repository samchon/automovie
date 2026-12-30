import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import type { CarDimension } from "./CarDimension";
import type { ICarDoorFitting } from "./ICarDoorFitting";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";

/**
 * A door's inside latch: a lever along the door on a stem that slides in a cup
 * on the panel. The fingers go behind the lever and pull it into the cabin.
 */
export function declareCarDoorLatch(door: {
  l: ICarLayout;
  role: "driver" | "passenger" | "rearLeft" | "rearRight";
  name: string;
  sign: -1 | 1;

  /** The door's rear edge on the cabin floor, on the centre line. */
  end: Bind<IAutoMovieModelAnchor>;

  /** The leaf's height above the floor. */
  height: Bind<number>;
}): ICarDoorFitting {
  const { l, role, name, sign, end, height } = door;
  const { latch } = l.build;
  const pull = l.d.latchPull;
  // The leaf's outer face lies in the body's side.
  const panel = difference(l.half, l.build.door.panel);
  // The cup is as deep as the stem goes out of it and stays in it.
  const depth = sum(pull, sum<never>(latch.foot, latch.held));
  const stand = sum(depth, latch.off);
  const lever = `door-latch-${name}`;
  const stem = `door-latch-stem-${name}`;
  const cup = `door-latch-cup-${name}`;
  const at = (inside: Bind<number>, z: Bind<number>): Bind<IAutoMovieModelAnchor> =>
    shiftCarAnchor(end, {
      x: scaled(sign, difference(panel, inside)),
      y: difference(height, latch.drop),
      z,
    });
  return {
    fixed: [cup],
    parts: [
      {
        id: lever,
        shape: {
          type: "box",
          width: latch.thickness,
          height: latch.height,
          depth: latch.length,
        },
        ...l.looks.metal,
      },
      {
        id: stem,
        shape: {
          type: "strut",
          radius: latch.stem,
          from: at(latch.foot, sum<never>(latch.ahead, latch.stemAhead)),
          to: at(stand, sum<never>(latch.ahead, latch.stemAhead)),
        },
        ...l.looks.metal,
      },
      {
        id: cup,
        shape: {
          type: "tube",
          radii: "face",
          stations: [0, depth].map((y) => ({
            y,
            outer: latch.cup,
            inner: latch.bore,
          })),
        },
        ...l.looks.dark,
      },
    ],
    fits: [{ parts: [lever, stem], depth: scaled<never>(0.5, latch.thickness) }],
    connections: [
      { parent: at(stand, latch.ahead), child: { part: lever } },
      {
        parent: {
          ...at(0, sum<never>(latch.ahead, latch.stemAhead)),
          turn: { z: scaled<never>(90, sign) },
        },
        child: { part: cup, align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: `${role}InteriorDoorLatch`,
        kind: "slider",
        axis: PRESSED,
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

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;
