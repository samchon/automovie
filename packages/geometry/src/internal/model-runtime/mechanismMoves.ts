import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelPlaceJoint,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { jointTraits } from "../affordance-admission/jointTraits";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { add, addScaled, cross, length, subtract } from "../vectors/vector3";
import type { IMechanismMove } from "./IMechanismMove";
import { modelPartName } from "./modelPartName";

/**
 * Prepare where the parts of a model go while two of its joints move and all others rest.
 *
 * A part moves with every joint between it and the model, so one joint may ride the other.
 */
export function mechanismMoves(
  leader: IAutoMovieModelPlaceJoint, follower: IAutoMovieModelPlaceJoint, owners: ReadonlyMap<string, string>,
  carrier: (joint: string) => string | null | undefined,
): (part: IAutoMovieModelAnchor["part"]) => IMechanismMove {
  const moves: ReadonlyMap<string, IMove> = new Map([
    [leader.id, moveOf(leader, 0)],
    [follower.id, moveOf(follower, 1)],
  ]);
  return (part) => {
    const chain: Set<string> = new Set();
    const own: IMove[] = [];
    const others: string[] = [];
    const name: string | null = modelPartName(part);
    let joint: string | null | undefined = name === null
      ? null
      : owners.get(name);
    for (; joint && !chain.has(joint); joint = carrier(joint)) {
      chain.add(joint);
      const move: IMove | undefined = moves.get(joint);
      if (move) own.push(move);
      else others.push(joint);
    }
    return {
      leads: chain.has(leader.id),
      follows: chain.has(follower.id),
      others: others.join(", "),
      place: (at, ...travels) =>
        own.reduce((place, move) => move.place(place, travels[move.index]!), at),
      along: (way, ...travels) =>
        own.reduce(
          (along, move) => move.along(along, travels[move.index]!),
          way,
        ),
      rates: (at, from, to) => {
        let place: IAutoMovieVector3 = at;
        let rates: IMechanismMove.IRates = { speed: 0, acceleration: 0 };
        for (const move of own) {
          rates = move.rates(place, rates, Math.abs(to[move.index] - from[move.index]));
          place = move.place(place, from[move.index]);
        }
        return rates;
      },
      turning: (way, from, to) => {
        let along: IAutoMovieVector3 = way;
        let turning: number = 0;
        for (const move of own) {
          turning = move.turning(along, turning, Math.abs(to[move.index] - from[move.index]));
          along = move.along(along, from[move.index]);
        }
        return turning;
      },
    };
  };
}

/** The motion of one joint about its place at rest. */
interface IMove {
  /** Which of the two travels it takes. */
  readonly index: 0 | 1;
  readonly place: (at: IAutoMovieVector3, travel: number) => IAutoMovieVector3;
  readonly along: (way: IAutoMovieVector3, travel: number) => IAutoMovieVector3;

  /** Carry the rates of a place through this joint, from the place at the start and how far the joint goes. */
  readonly rates: (
    at: IAutoMovieVector3,
    carried: IMechanismMove.IRates,
    travel: number,
  ) => IMechanismMove.IRates;

  /** The same for how fast a unit direction turns. */
  readonly turning: (way: IAutoMovieVector3, carried: number, travel: number) => number;
}

function moveOf(joint: IAutoMovieModelPlaceJoint, index: 0 | 1): IMove {
  const { frame } = joint;
  const { turns, way } = jointTraits(joint);
  const direction: IAutoMovieVector3 = rotateVector(frame.rotation, way);
  if (!turns)
    return {
      index,
      place: (at, travel) => addScaled(at, direction, travel),
      along: (along) => along,
      rates: (_at, { speed, acceleration }, travel) => ({ speed: speed + travel, acceleration }),
      turning: (_way, carried) => carried,
    };
  const pivot: IAutoMovieVector3 = frame.translation;
  const turn = prepareAxisAngle(direction);
  let cachedTravel: number = 0;
  let cachedRotation: IAutoMovieQuaternion | undefined;
  const rotationOf = (travel: number): IAutoMovieQuaternion => {
    if (cachedRotation === undefined || travel !== cachedTravel) {
      cachedTravel = travel;
      cachedRotation = turn(travel);
    }
    return cachedRotation;
  };
  return {
    index,
    place: (at, travel) =>
      travel ? add(pivot, rotateVector(rotationOf(travel), subtract(at, pivot))) : at,
    along: (along, travel) => travel ? rotateVector(rotationOf(travel), along) : along,
    rates: (at, { speed, acceleration }, travel) => {
      const turn: number = travel * (Math.PI / 180);
      // The place may go away from the hinge line by as much as it goes at all.
      const arm: number = length(cross(direction, subtract(at, pivot))) + speed;
      return {
        speed: turn * arm + speed,
        acceleration: turn * turn * arm + 2 * turn * speed + acceleration,
      };
    },
    // A direction along the hinge line keeps, but for what it has turned already.
    turning: (way, carried, travel) =>
      travel * (Math.PI / 180) * (length(cross(direction, way)) + carried) + carried,
  };
}
