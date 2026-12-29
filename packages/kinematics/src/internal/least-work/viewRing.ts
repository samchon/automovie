import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieDirections,
  IAutoMovieResolvedRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRingView } from "./IRingView";
import type { ISweptRing } from "./ISweptRing";
import type { RingPoint } from "./RingPoint";
import { sweepRing } from "./sweepRing";

/**
 * See a ring along its hinges, or give `null` when it is not one that stays in a plane.
 *
 * All its hinges have to be parallel and all its slides across them. The place of its end
 * has to be stated in that plane by plain numbers. What it says of turns is not looked at
 * here: two coordinates close the place, and whoever checks the ring finds a turn that is
 * missed.
 *
 * @param ways Coordinates that carry the first and the second frame and not both, each from
 * the root on.
 * @param values Values of all coordinates of the rig.
 * @param swept Optional precomputed initial derivative sweep shared with nonplanar checks.
 */
export function viewRing(
  rig: IAutoMovieResolvedRig,
  { a, b, hold }: IAutoMovieResolvedRig.ILoop,
  ways: readonly [a: readonly number[], b: readonly number[]],
  values: Float64Array,
  swept?: ISweptRing,
): IRingView | null {
  const { cross, dot, length, scale, subtract } = AutoMovieGeometryVector3;
  const resolved: ISweptRing | null = swept ?? sweepRing(rig, { a, b }, ways, values);
  if (resolved === null) return null;
  const { first, second, side0, side1 } = resolved;
  const all = [
    ...[...side0].reverse().map((joint) => ({ ...joint, sense: -1, from: first.link })),
    ...side1.map((joint) => ({ ...joint, sense: 1, from: second.link })),
  ];
  const hinge = all.find(({ turn }): boolean => length(turn) > 0);
  if (hinge === undefined) return null;
  const normal: IAutoMovieVector3 = scale(hinge.turn, 1 / length(hinge.turn));
  for (const { shift, turn } of all) {
    const size: number = length(turn);
    // Off the plane go a hinge that leans and a slide that does not lie across.
    if (
      size > 0 ? length(cross(normal, turn)) > FLATNESS * size : Math.abs(dot(normal, shift)) > FLATNESS * length(shift)
    )
      return null;
  }

  // The end is asked in the axes of the first frame.
  const place: number[] = [];
  for (const [index, name] of (["x", "y", "z"] as const).entries()) {
    const stated: IAutoMovieDirections[typeof name] = hold[name];
    const held: number | null = stated === undefined
      ? 0
      : stated.type === "held" && typeof stated.value === "number"
        ? stated.value
        : null;
    const axis: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      first.at.rotation,
      { x: index === 0 ? 1 : 0, y: index === 1 ? 1 : 0, z: index === 2 ? 1 : 0 },
    );
    if (held === null && length(cross(normal, axis)) > FLATNESS) return null;
    place.push(held ?? 0);
  }
  const goal: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareCompose(first.at)(
    {
      position: { x: place[0]!, y: place[1]!, z: place[2]! },
      rotation: AutoMovieGeometryQuaternion.identity(),
    },
  ).position;

  const side: IAutoMovieVector3 = cross(
    normal,
    Math.abs(normal.x) < 1 / 2 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 },
  );
  const right: IAutoMovieVector3 = scale(side, 1 / length(side));
  const up: IAutoMovieVector3 = cross(normal, right);
  const flat = (vector: IAutoMovieVector3): RingPoint => [
    dot(right, vector),
    dot(up, vector),
  ];
  const end: RingPoint = flat(second.at.position);
  return {
    goal: flat(goal),
    end,
    joints: all.map((
      { coordinate, sense, from, shift, turn },
    ): IRingView.IJoint => {
      const angle: number = dot(normal, turn);
      const [x, y]: RingPoint = flat(from);
      const [u, v]: RingPoint = flat(shift);
      const away: RingPoint = flat(subtract(second.at.position, from));
      return {
        coordinate,
        turn: sense * angle,
        // A point stays where the shift and the turn undo each other.
        pivot: angle === 0 ? [0, 0] : [x - v / angle, y + u / angle],
        shift: [sense * (u - angle * away[1]), sense * (v + angle * away[0])],
      };
    }),
  };
}

/** Greatest size of what leaves the plane, as a share of a unit vector or metres. */
const FLATNESS: number = 1e-9;
