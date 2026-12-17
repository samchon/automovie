import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceCoupling,
  IAutoMovieAffordanceTravelRange,
  IAutoMovieJoint,
  IAutoMovieModelAnchor,
  IAutoMovieModelCoupling,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
  IAutoMovieVector3,
} from "@automovie/interface";

import { REVERSIBLE } from "../../affordance-admission/REVERSIBLE";
import { affordanceTravelRange } from "../../affordance-admission/affordanceTravelRange";
import { adjacentFloat64 } from "../../binary64/binary64Operations/adjacentFloat64";
import { articulationJoint } from "../../entity-preparation/articulationJoint";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import type { IModelContacts } from "../IModelContacts";
import type { IModelContext } from "../IModelContext";
import { MODEL_CLOSED } from "../MODEL_CLOSED";
import { attemptModel } from "../attemptModel";
import { hostModelAnchor } from "../hostModelAnchor";
import { placeModelAnchor } from "../placeModelAnchor";
import { readModelAnchor } from "../readModelAnchor";
import type { IModelMechanism } from "./IModelMechanism";
import { coupleAckermann } from "./coupleAckermann";
import { coupleLevel } from "./coupleLevel";
import { coupleLine } from "./coupleLine";
import { coupleSliderCrank } from "./coupleSliderCrank";

/** A travel's least and greatest. */
type Range = readonly [least: number, most: number];

/**
 * Write how each declared joint follows another, a mechanism as its table, and
 * give the joint of the pair that states no travel the range of the other.
 *
 * Joints are coupled in the order their ranges become known, so a range runs
 * along a chain of any declared order.
 *
 * @param affordances The published joints; a coupled one's `follows`, `travel`
 *   and `reverse` are set.
 */
export function coupleModelJoints(
  context: IModelContext,
  contacts: Pick<IModelContacts, "carriers" | "groups" | "hosts">,
  affordances: readonly IAutoMovieAffordance[],
): void {
  const joints: ReadonlyMap<string, IAutoMovieAffordance> = new Map(
    affordances.map((joint: IAutoMovieAffordance) => [joint.id, joint]),
  );
  let open: IAutoMovieModelJoint[] = (context.declaration.joints ?? []).filter(
    (joint: IAutoMovieModelJoint): boolean =>
      joint.kind !== "ball" &&
      joint.follows !== undefined &&
      joints.has(joint.id),
  );
  for (;;) {
    const rest: IAutoMovieModelJoint[] = open.filter(
      (joint: IAutoMovieModelJoint): boolean => !settle(joint, false),
    );
    if (rest.length === open.length) break;
    open = rest;
  }
  for (const joint of open) settle(joint, true);

  /** Couple one joint once the range it reads is known. */
  function settle(joint: IAutoMovieModelJoint, last: boolean): boolean {
    if (joint.kind === "ball") return true;
    const follows: IAutoMovieModelCoupling = joint.follows!;
    const follower: IAutoMovieAffordance = joints.get(joint.id)!;
    const leader: IAutoMovieAffordance | undefined = joints.get(follows.id);
    let settled: boolean = true;
    attemptModel(context, "articulation", joint.id, follows, (): void => {
      if (follows.type === "ratio" || follows.type === "table") {
        follower.follows = follows;
        if (follows.type === "ratio" && leader !== undefined)
          settled = scale(follower, leader, follows.ratio) || last;
        return;
      }
      if (leader === undefined)
        throw new Error(`it follows "${follows.id}", which is no joint of the model`);
      const led: boolean =
        follows.type === "ackermann" || follows.type === "line";
      const source: IAutoMovieAffordance = led ? leader : follower;
      if (!bounded(source)) {
        settled = last;
        if (last)
          throw new Error(`"${source.id}" states no travel, which its coupling reads`);
        return;
      }
      const rows: IAutoMovieAffordanceCoupling.IPoint[] = tabulate(
        joint,
        follows,
        follower,
        leader,
        rangeOf(source),
      );
      if (rows[0]!.leader > rows.at(-1)!.leader) rows.reverse();
      const other: IAutoMovieAffordance = led ? follower : leader;
      if (!bounded(other))
        limit(
          other,
          rows.map((row: IAutoMovieAffordanceCoupling.IPoint): number =>
            led ? row.follower : row.leader,
          ),
        );
      follower.follows = {
        type: "table",
        id: follows.id,
        table: rows,
        ...(follows.reversible === undefined
          ? {}
          : { reversible: follows.reversible }),
      };
    });
    return settled;
  }

  /** The rows of a mechanism over the range of the joint that states one. */
  function tabulate(
    joint: IAutoMovieModelJoint,
    follows: Exclude<IAutoMovieModelCoupling, IAutoMovieAffordanceCoupling>,
    follower: IAutoMovieAffordance,
    leader: IAutoMovieAffordance,
    range: Range,
  ): IAutoMovieAffordanceCoupling.IPoint[] {
    if (follows.type === "ackermann") return coupleAckermann(follows, range);
    if (follows.type === "slider-crank")
      return coupleSliderCrank(follows, range);
    if (follows.type === "level") {
      const mechanism: IModelMechanism = join(
        follower,
        leader,
        follows.point,
        follows.against,
      );
      const gap: number = mechanism.held.y - mechanism.drawn.y;
      if (!(Math.abs(gap) <= MODEL_CLOSED))
        throw new Error(
          `at rest its point stands ${gap} m over the one it should keep level with`,
        );
      return coupleLevel(mechanism, range, follows.step);
    }
    const line: IAutoMovieModelLine | undefined = (
      context.declaration.lines ?? []
    ).find(({ id }: IAutoMovieModelLine): boolean => id === follows.line);
    if (line === undefined)
      throw new Error(`"${follows.line}" is no line of the model`);
    const held: boolean = carrierOf(line.from) === joint.id;
    return coupleLine(
      join(
        follower,
        leader,
        held ? line.from : line.to,
        held ? line.to : line.from,
      ),
      range,
      line.radius,
    );
  }

  /** A turning joint and the sliding one it follows, with a point of each. */
  function join(
    follower: IAutoMovieAffordance,
    leader: IAutoMovieAffordance,
    held: IAutoMovieModelAnchor,
    drawn: IAutoMovieModelAnchor,
  ): IModelMechanism {
    for (const [anchor, { id }] of [
      [held, follower],
      [drawn, leader],
    ] as const) {
      readModelAnchor(context, anchor, new Set(), [follower.id]);
      if (carrierOf(anchor) !== id)
        throw new Error(`"${id}" carries no point of its mechanism`);
    }
    if (contacts.hosts.get(follower.id) !== contacts.hosts.get(leader.id))
      throw new Error(`it and "${leader.id}" ride different joints`);
    const slide: IAutoMovieJoint = articulationJoint(leader);
    if (slide.type !== "prismatic")
      throw new Error(`"${leader.id}" does not move along a line`);
    const turn: IAutoMovieJoint = articulationJoint(follower);
    if (turn.type !== "revolute" && turn.type !== "continuous")
      throw new Error("it does not turn");
    return {
      centre: follower.frame.translation,
      axis: rotateVector(follower.frame.rotation, turn.axis),
      held: placeModelAnchor(context, held).position,
      drawn: placeModelAnchor(context, drawn).position,
      toward: rotateVector(leader.frame.rotation, slide.axis),
    };
  }

  function carrierOf(anchor: IAutoMovieModelAnchor): string | null {
    return hostModelAnchor(context, contacts, anchor, null);
  }
}

/** Whether a joint states its range; an unlimited crank does. */
function bounded({ kind, travel }: IAutoMovieAffordance): boolean {
  return travel !== undefined || kind === "crank";
}

function rangeOf(joint: IAutoMovieAffordance): Range {
  const { minimum, maximum }: IAutoMovieAffordanceTravelRange.IResult =
    affordanceTravelRange(joint);
  if (minimum === null || maximum === null)
    throw new Error(`"${joint.id}" turns without limit`);
  return [minimum, maximum];
}

/**
 * Give one joint of a ratio the range of the other.
 *
 * A leader's end is rounded toward rest where its product with the ratio would
 * leave the follower's range.
 *
 * @returns Whether either range was known.
 */
function scale(
  follower: IAutoMovieAffordance,
  leader: IAutoMovieAffordance,
  ratio: number,
): boolean {
  if (bounded(leader)) {
    if (!bounded(follower) && leader.travel !== undefined)
      limit(
        follower,
        rangeOf(leader).map((end: number): number => ratio * end),
      );
    return true;
  }
  if (!bounded(follower)) return false;
  if (ratio === 0 || follower.travel === undefined) return true;
  limit(
    leader,
    rangeOf(follower).map((end: number): number => {
      const value: number = end / ratio;
      return Math.abs(value * ratio) > Math.abs(end)
        ? adjacentFloat64(value, value < 0)
        : value;
    }),
  );
  return true;
}

/** Give a joint the range its coupling reaches. */
function limit(
  joint: IAutoMovieAffordance,
  values: readonly number[],
): void {
  const least: number = Math.min(...values);
  const most: number = Math.max(...values);
  if (!(least <= 0 && most >= 0))
    throw new Error(
      `it moves "${joint.id}" from ${least} to ${most}, which leaves out its rest`,
    );
  if (joint.kind === "wheel") {
    joint.travel = Math.max(-least, most);
    return;
  }
  if (least < 0 && !REVERSIBLE.has(joint.kind))
    throw new Error(
      `it moves "${joint.id}" back to ${least}, where a "${joint.kind}" does not go`,
    );
  if (most > 0) joint.travel = most;
  if (least < 0) joint.reverse = -least;
}
