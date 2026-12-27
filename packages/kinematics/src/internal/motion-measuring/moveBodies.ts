import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedRig,
  IAutoMovieRigJoint,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { holdsAt } from "../staged-motion/holdsAt";
import { partedDuring } from "../staged-motion/partedDuring";
import type { IMovedBody } from "./IMovedBody";
import type { IMovedFreedom } from "./IMovedFreedom";
import type { IMovingFrame } from "./IMovingFrame";
import { curveState } from "./curveState";
import { shiftMoving } from "./shiftMoving";
import { spinCurve } from "./spinCurve";
import { spinVector } from "./spinVector";
import { turnMoving } from "./turnMoving";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const WORLD: IMovingFrame = {
  position: NONE,
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  velocity: NONE,
  turning: NONE,
  acceleration: NONE,
  turningRate: NONE,
};

/**
 * Read a body with the velocities and accelerations of all its links from the curves alone.
 *
 * Every joint is one step from its parent, and so is the hold of a body by a link of
 * another one. A body whose holder is read too is read behind it. A link that came off is
 * placed by its own curves in the world.
 *
 * @returns Reads a body that exists at that second and side. Each is read once.
 */
export function moveBodies(
  motion: IAutoMovieStagedMotion,
  second: number,
  side: AutoMovieCompilerSide,
): (
  body: number,
) => IMovedBody {
  const known: Map<number, IMovedBody> = new Map();
  const read = (number: number): IMovedBody => {
    const before: IMovedBody | undefined = known.get(number);
    if (before) return before;
    const body: IAutoMovieStagedBody = motion.bodies[number]!;
    const placement = body.placements.find(({ interval }) =>
      holdsAt(interval, second, side),
    )!;
    const holder: IMovingFrame = placement.type === "held"
      ? read(placement.body).links[placement.link]!
      : WORLD;
    const laid = (
      from: IMovingFrame,
      { place: at, attitude }: { readonly place: number; readonly attitude: number },
    ): IMovingFrame => {
      const [place, speed, acceleration] = curveState(
        motion.curves[at]!,
        second,
        side,
      ).map(vectorOf);
      return turnMoving(
        shiftMoving(from, place!, speed!, acceleration!),
        spinCurve(curveState(motion.curves[attitude]!, second, side)),
      );
    };
    const parted: ReadonlyMap<number, IMovingFrame> = new Map(
      partedDuring(body, placement).map((one) => [one.link, laid(WORLD, one)]),
    );
    const root: IMovingFrame = laid(holder, placement);
    const moved: IMovedBody = moveLinks(
      body.rig,
      root,
      parted,
      (coordinate) => {
        const curve: number = body.coordinates[coordinate]!;
        if (curve < 0) return [body.still[coordinate]!, 0, 0];
        const [value, rate, bend] = curveState(
          motion.curves[curve]!,
          second,
          side,
        );
        return [value[0]!, rate[0]!, bend[0]!];
      },
    );
    known.set(number, moved);
    return moved;
  };
  return read;
}

function vectorOf(list: Float64Array): IAutoMovieVector3 {
  return { x: list[0]!, y: list[1]!, z: list[2]! };
}

function moveLinks(
  rig: IAutoMovieResolvedRig,
  root: IMovingFrame,
  parted: ReadonlyMap<number, IMovingFrame>,
  stateOf: (coordinate: number) => readonly [number, number, number],
): IMovedBody {
  const { addScaled, cross, scale } = AutoMovieGeometryVector3;
  const { DEG2RAD, rotateVector } = AutoMovieGeometryQuaternion;
  const links: IMovingFrame[] = [root];
  const freedoms: (IMovedFreedom | null)[] = rig.coordinates.map(() => null);
  for (const { parent, joint, first } of rig.links.slice(1)) {
    const off: IMovingFrame | undefined = parted.get(links.length);
    if (off) {
      links.push(off);
      continue;
    }
    const { frame, motion }: IAutoMovieRigJoint = rig.rig.joints![joint]!;
    let moving: IMovingFrame = shiftMoving(links[parent]!, frame.position);
    moving =
      turnMoving(moving, { rotation: frame.rotation, turning: NONE, turningRate: NONE });
    const turn = (coordinate: number, axis: IAutoMovieVector3): void => {
      const [value, rate, bend] = stateOf(coordinate).map(
        (one) => one * DEG2RAD,
      );
      freedoms[coordinate] =
        { slides: false, axis: rotateVector(moving.rotation, axis), point: moving.position, rate: rate! };
      moving =
        turnMoving(moving, spinVector(scale(axis, value!), scale(axis, rate!), scale(axis, bend!)));
    };
    if (motion.type === "axes")
      for (const [index, axis] of motion.axes.entries()) {
        const coordinate: number = first + index;
        if (axis.motion === "turn") {
          turn(coordinate, axis.direction);
          continue;
        }
        const [value, rate, bend] = stateOf(coordinate);
        freedoms[coordinate] =
          { slides: true, axis: rotateVector(moving.rotation, axis.direction), point: moving.position, rate };
        moving =
          shiftMoving(moving, scale(axis.direction, value), scale(axis.direction, rate), scale(axis.direction, bend));
      }
    else {
      const across: IAutoMovieVector3 = cross(motion.axis, motion.side);
      const [x, y] = [stateOf(first), stateOf(first + 1)].map((state) =>
        state.map((one) => one * DEG2RAD),
      );
      const mix = (order: number): IAutoMovieVector3 => addScaled(
        scale(motion.side, x![order]!),
        across,
        y![order]!,
      );
      for (const [index, side] of [motion.side, across].entries())
        freedoms[first + index] = {
          slides: false, point: moving.position, rate: [x, y][index]![1]!,
          axis: rotateVector(moving.rotation, spinVector(mix(0), side, NONE).turning),
        };
      moving = turnMoving(moving, spinVector(mix(0), mix(1), mix(2)));
      turn(first + 2, motion.axis);
    }
    links.push(moving);
  }
  return {
    links,
    freedoms,
    value: (coordinate) => stateOf(coordinate)[0],
    parted: new Set(parted.keys()),
  };
}
