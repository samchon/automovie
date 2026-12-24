import type {
  IAutoMovieAffordanceJoint,
  IAutoMovieModelAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { jointTraits } from "../affordance-admission/jointTraits";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { add, addScaled, subtract } from "../vectors/vector3";
import { modelPartName } from "./modelPartName";

/**
 * Prepare where the parts of a model go while two of its joints move and all others rest.
 *
 * A part moves with every joint between it and the model, so one joint may ride the other.
 */
export function mechanismMoves(
  leader: IAutoMovieAffordanceJoint, follower: IAutoMovieAffordanceJoint, owners: ReadonlyMap<string, string>,
  carrier: (joint: string) => string | null | undefined,
): (part: IAutoMovieModelAnchor["part"]) => IMechanismMove {
  const moves: ReadonlyMap<string, IMove> = new Map([[leader.id, moveOf(leader, 0)], [follower.id, moveOf(follower, 1)]]);
  return (part) => {
    const chain: Set<string> = new Set();
    const name: string | null = modelPartName(part);
    let joint: string | null | undefined = name === null ? null : owners.get(name);
    for (; joint && !chain.has(joint); joint = carrier(joint)) chain.add(joint);
    const own: readonly IMove[] = [...chain].flatMap((id) => moves.get(id) ?? []);
    return {
      leads: chain.has(leader.id),
      follows: chain.has(follower.id),
      others: [...chain].filter((id) => !moves.has(id)).join(", "),
      place: (at, ...travels) => own.reduce((place, move) => move.place(place, travels[move.index]!), at),
      along: (way, ...travels) => own.reduce((along, move) => move.along(along, travels[move.index]!), way),
    };
  };
}

/** How a part moves with a leader and its follower. */
export interface IMechanismMove {
  /** Whether the leader moves it. */
  readonly leads: boolean;

  /** Whether the follower moves it. */
  readonly follows: boolean;

  /** The names of all other joints that move it. */
  readonly others: string;

  /** Where a place of the part goes, in the frame of the model. */
  readonly place: (at: IAutoMovieVector3, leader: number, follower: number) => IAutoMovieVector3;

  /** Where a direction of the part turns. */
  readonly along: (way: IAutoMovieVector3, leader: number, follower: number) => IAutoMovieVector3;
}

/** The motion of one joint about its place at rest. */
interface IMove {
  /** Which of the two travels it takes. */
  readonly index: 0 | 1;
  readonly place: (at: IAutoMovieVector3, travel: number) => IAutoMovieVector3;
  readonly along: (way: IAutoMovieVector3, travel: number) => IAutoMovieVector3;
}

function moveOf(joint: IAutoMovieAffordanceJoint, index: 0 | 1): IMove {
  const { frame } = joint;
  const { turns, way } = jointTraits(joint);
  const direction: IAutoMovieVector3 = rotateVector(frame.rotation, way);
  if (!turns)
    return { index, place: (at, travel) => addScaled(at, direction, travel), along: (along) => along };
  const pivot: IAutoMovieVector3 = frame.translation;
  const turn = prepareAxisAngle(direction);
  return {
    index,
    place: (at, travel) => travel ? add(pivot, rotateVector(turn(travel), subtract(at, pivot))) : at,
    along: (along, travel) => travel ? rotateVector(turn(travel), along) : along,
  };
}
