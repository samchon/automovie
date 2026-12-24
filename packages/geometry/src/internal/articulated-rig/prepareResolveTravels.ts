import type {
  IAutoMovieAngleRange,
  IAutoMovieConstraintError,
  IAutoMovieErrorRange,
  IAutoMovieResult,
} from "@automovie/interface";

import { ANGLE_PAST_RANGE } from "../joint-rom/ANGLE_PAST_RANGE";
import type { IArticulatedJoint } from "./IArticulatedJoint";
import type { IPreparedArticulation } from "./IPreparedArticulation";
import type { ITravelCoupling } from "./ITravelCoupling";
import type { ITravelJoint } from "./ITravelJoint";
import type { ITravels } from "./ITravels";
import type { TellPose } from "./TellPose";
import { prepareApplyCoupling } from "./prepareApplyCoupling";
import { prepareInvertCoupling } from "./prepareInvertCoupling";

/**
 * Prepare every one-axis joint's value: given travels first, reversible followers
 * turned into their leaders' values, on up their chain to its first leader, in
 * the order the caller gave them, then
 * couplings in dependency order, and every value checked against its limit. A
 * follower named without a reversible coupling, a leader given and derived
 * differently, or two followers needing one leader at different values, in
 * either order, is refused. A caller that is told of it instead gets every joint
 * where it was asked to stand: such a follower leaves its coupling, and its
 * leader keeps the value it had first.
 *
 * An angle may pass its limit by {@link ANGLE_PAST_RANGE}. A slide has no such value here, since
 * the accuracy of a distance belongs to whoever asks.
 *
 * A chain resolves to its first leader as MoveIt's `RobotModel::buildMimic`
 * folds a joint that mimics a mimic onto the one it finally follows
 * (moveit2 1794b8efa4, `moveit_core/robot_model/src/robot_model.cpp`, BSD-3).
 * MoveIt only computes forward (`RobotState::updateMimicJoint`); a stated
 * follower here walks back by each link's own inverse, one link at a time.
 */
export function prepareResolveTravels<Bone extends string>(
  resolution: readonly number[],
  ordered: readonly IPreparedArticulation<Bone>[],
  names: readonly Bone[],
  leaders: readonly number[],
  holders: readonly number[],
): ITravels {
  const joints: readonly ITravelJoint[] = resolution.flatMap(
    (at: number): ITravelJoint[] => {
      const joint: IArticulatedJoint = ordered[at]!.joint;
      if (joint.type === "fixed" || joint.type === "spherical") return [];
      return [
        {
          at,
          limit: joint.limit,
          unit: joint.type === "prismatic" ? "m" : "degrees",
          coupling:
            joint.coupling === null
              ? null
              : {
                  leader: leaders[at]!,
                  apply: prepareApplyCoupling(joint.coupling),
                  invert:
                    joint.coupling.reversible === true
                      ? prepareInvertCoupling(joint.coupling, travelPath(at))
                      : null,
                },
          interlock:
            joint.interlock === null
              ? null
              : {
                  at: holders[at]!,
                  by: joint.interlock.by,
                  free: joint.interlock.free,
                },
        },
      ];
    },
  );
  const placed: (ITravelJoint | undefined)[] = [];
  for (const joint of joints) placed[joint.at] = joint;
  return (
    travels: readonly (number | undefined)[],
    order: readonly number[],
    tell?: TellPose,
  ): ReturnType<ITravels> => {
    const given: (number | undefined)[] = [...travels];
    // Values of followers that left their coupling, and joints whose range was told.
    const loose: (number | undefined)[] = [];
    const beyond: Set<number> = new Set();
    // Whoever is not told gets the first refusal as the answer.
    const stops = (
      failure: IAutoMovieResult.IFailure<null, IAutoMovieConstraintError>,
      at: number,
    ): boolean => {
      if (tell === undefined) return true;
      for (const { reason, value } of failure.errors)
        tell(["travels", names[at]!], reason, typeof value === "number" ? value : null);
      return false;
    };
    // The stated follower whose chain first set each unstated leader.
    const setters: (number | undefined)[] = [];
    for (const at of order) {
      // A follower's value turns into its leader's, and on up a chain of
      // reversible couplings to the one that leads them all, since only that
      // one's value drives the rest.
      let follower: number = at;
      let value: number = travels[at]!;
      // A table read backward stops at its ends, so a stated follower is held
      // to its own range before it turns into its leader's value.
      const { limit, unit, coupling: first } = placed[at]!;
      if (
        first !== null &&
        limit !== null &&
        passes(value, limit, unit)
      ) {
        const failure = refuse(
          at,
          value,
          "range",
          `Articulated ${names[at]} value ${value} violates its declared range [${limit.min}, ${limit.max}]`,
          "Set the joint within its declared travel range.",
          { kind: "range", minimum: limit.min, maximum: limit.max, unit },
        );
        if (stops(failure, at)) return failure;
        beyond.add(at);
        // Its leader goes as far as the coupling takes it, and the joint itself further.
        loose[at] = value;
        value = Math.min(limit.max, Math.max(limit.min, value));
      }
      for (
        let coupling: ITravelCoupling | null = placed[at]!.coupling;
        coupling !== null;
        coupling = placed[follower]?.coupling ?? null
      ) {
        if (coupling.invert === null) {
          const failure = refuse(
            follower,
            value,
            "type",
            follower === at
              ? `Articulated ${names[at]} is coupled and cannot be set directly`
              : `Articulated ${names[at]} leads back to ${names[follower]}, which is coupled without a way back`,
            "Set the leader or use a reversible follower.",
          );
          if (stops(failure, at)) return failure;
          loose[follower] ??= value;
          break;
        }
        const inverted: ReturnType<typeof coupling.invert> =
          coupling.invert(value);
        if (!inverted.success) {
          if (stops(inverted, at)) return inverted;
          loose[follower] ??= value;
          break;
        }
        const derived: number = inverted.value;
        // One leader drives every follower, so a value it already has, stated
        // or derived from another follower, must be the one this chain needs.
        const known: number | undefined = given[coupling.leader];
        if (known !== undefined && known !== derived) {
          const setter: number | undefined = setters[coupling.leader];
          const failure = refuse(
            at,
            travels[at],
            "type",
            setter === undefined
              ? `Articulated ${names[at]} and its leader ${names[coupling.leader]} conflict`
              : `Articulated ${names[at]} and ${names[setter]} need ${names[coupling.leader]} at different values`,
            "Give the joint and leader consistent values.",
          );
          if (stops(failure, at)) return failure;
          loose[follower] ??= value;
          break;
        }
        given[coupling.leader] = derived;
        setters[coupling.leader] ??= at;
        follower = coupling.leader;
        value = derived;
      }
    }
    const values: (number | undefined)[] = [];
    for (const { at, limit, coupling, unit } of joints) {
      const value: number = loose[at] ?? (
        coupling === null
          ? (given[at] ?? 0)
          : coupling.apply(values[coupling.leader]!));
      if (limit !== null && !beyond.has(at) && passes(value, limit, unit)) {
        const failure = refuse(
          at,
          value,
          "range",
          `Articulated ${names[at]} value ${value} violates its declared range [${limit.min}, ${limit.max}]`,
          "Set the joint within its declared travel range.",
          { kind: "range", minimum: limit.min, maximum: limit.max, unit },
        );
        if (stops(failure, at)) return failure;
      }
      values[at] = value;
    }
    // An interlocked joint moves only while its holder lies in its free range.
    for (const { at, interlock } of joints) {
      if (interlock === null || values[at] === 0) continue;
      const held: number = values[interlock.at] ?? 0;
      if (passes(held, interlock.free, placed[interlock.at]!.unit)) {
        const failure = refuse(
          interlock.at,
          held,
          "range",
          `Articulated ${names[at]} is locked: ${interlock.by} at ${held} lies outside its free range [${interlock.free.min}, ${interlock.free.max}]`,
          "Move the holder into its free range before moving the interlocked joint.",
          {
            kind: "range",
            minimum: interlock.free.min,
            maximum: interlock.free.max,
            unit: placed[interlock.at]!.unit,
          },
        );
        if (stops(failure, at)) return failure;
      }
    }
    return { success: true, value: values };
  };

  function passes(
    value: number,
    range: IAutoMovieAngleRange,
    unit: ITravelJoint["unit"],
  ): boolean {
    const past: number = unit === "m" ? 0 : ANGLE_PAST_RANGE;
    return value < range.min - past || value > range.max + past;
  }

  function travelPath(at: number): string {
    return "$input.travels[" + JSON.stringify(names[at]) + "]";
  }

  function refuse(
    at: number,
    value: unknown,
    kind: IAutoMovieConstraintError["kind"],
    reason: string,
    fix: string,
    feasible?: IAutoMovieErrorRange,
  ): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
    return {
      success: false,
      value: null,
      errors: [
        {
          domain: "constraint",
          kind,
          severity: "error",
          path: travelPath(at),
          value,
          reason,
          fix,
          expected: fix,
          ...(feasible === undefined ? {} : { feasible }),
        },
      ],
    };
  }
}
