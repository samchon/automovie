import type {
  IAutoMovieQuaternion,
  IAutoMovieRigCoordinate,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";
import { inverse } from "../rotation/quaternion/inverse";
import { multiply } from "../rotation/quaternion/multiply";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { dot, length, normalize, scale, subtract } from "../vectors/vector3";
import type { IBentPart } from "./IBentPart";
import type { IMadeJoint } from "./IMadeJoint";
import { fewerRows } from "./fewerRows";

/**
 * Make the joints that carry a thing through stated places, straight from one to the next
 * and turning evenly: a slide for each axis along which the places differ, and one turn.
 *
 * The slides lie along the axes that the thing has at rest. The turn needs one direction
 * that all places share.
 *
 * @param places The places by rising values of what drives it, with the one at rest among them.
 * @param still Number of the place at rest, whose value counts as 0 for every joint.
 * @param tell Hears that the places turn about several directions. Then the thing keeps its attitude.
 * @returns The joints, each after the one that it rides. None where nothing moves.
 */
export function followPlaces(
  thing: {
    readonly id: string;
    readonly parent: () => string | null;
    readonly by: IAutoMovieRigCoordinate;
    readonly repeats?: true;
    readonly path: IMadeJoint["path"];
  },
  places: readonly { readonly leader: number; readonly frame: IAutoMovieTransform }[],
  still: number,
  tell: (reason: string) => void,
): readonly IMadeJoint[] {
  const { id, by, path } = thing;
  const rest: IAutoMovieTransform = places[still]!.frame;
  const back: IAutoMovieQuaternion = inverse(rest.rotation);
  const moves: readonly IAutoMovieVector3[] = places.map(({ frame }) =>
    rotateVector(back, subtract(frame.translation, rest.translation)),
  );
  const joints: IMadeJoint[] = [];
  let parent: () => string | null = thing.parent;
  const push = (
    name: string,
    kind: IMadeJoint["kind"],
    direction: IAutoMovieVector3,
    values: readonly number[],
  ): void => {
    joints.push({
      id: `${id}-${name}`,
      kind,
      parent,
      frame: rest,
      direction,
      range: kind === "slider"
        ? [Math.min(...values), Math.max(...values)]
        : null,
      follows: {
        by,
        rows: fewerRows(
          values.map(
            (follower, i): IBentPart.IRow => ({
              leader: places[i]!.leader,
              follower,
            }),
          ),
        ),
        ...(thing.repeats && { repeats: true }),
      },
      path,
    });
    parent = () => `${id}-${name}`;
  };
  for (const axis of ["x", "y", "z"] as const) {
    const values: readonly number[] = moves.map((move) => move[axis]);
    if (values.some((value) => Math.abs(value) > STILL))
      push(axis, "slider", { x: 0, y: 0, z: 0, [axis]: 1 }, values);
  }

  /** The turn from each place to the next one, as a direction times degrees. */
  const turns: IAutoMovieVector3[] = [];
  for (let i: number = 1; i < places.length; ++i) {
    const { x, y, z, w } = multiply(
      inverse(places[i - 1]!.frame.rotation),
      places[i]!.frame.rotation,
    );
    const sine: number = hypotBinary64(x, y, z);
    const degrees: number = 2 *
      atan2Binary64(sine, Math.abs(w)) *
      (180 /
      Math.PI) *
      (w < 0 ? -1 : 1);
    turns.push(
      sine === 0 ? { x: 0, y: 0, z: 0 } : scale({ x, y, z }, degrees / sine),
    );
  }
  const widest: IAutoMovieVector3 = turns.reduce(
    (most, turn) => length(turn) > length(most) ? turn : most,
    { x: 0, y: 0, z: 0 },
  );
  if (length(widest) <= STILL) return joints;
  const direction: IAutoMovieVector3 = normalize(widest);
  // The direction reads alike at every place only where all of them turn about it.
  if (
    turns.some(
    (turn) => length(subtract(turn, scale(direction, dot(turn, direction)))) > ONE_WAY,
  )
  ) {
    tell(
      "The places turn about more than one direction, so what goes through them keeps its attitude.",
    );
    return joints;
  }
  const angles: number[] = [0];
  for (const turn of turns) angles.push(angles.at(-1)! + dot(turn, direction));
  push(
    "turn",
    "hinge",
    direction,
    angles.map((angle) => angle - angles[still]!),
  );
  return joints;
}

/** Metres and degrees that are rounding. */
const STILL: number = 1e-9;

/** Degrees by which rounding of stated places may tilt the direction of their turn. */
const ONE_WAY: number = 1e-4;
