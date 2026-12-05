import type { IAutoMovieMotionPreparationSuccess, IAutoMovieMotionProfile } from "@automovie/interface";

import { createStationaryMotionProfileState } from "../closed-form/createStationaryMotionProfileState";
import { prepareRestMotionProfile } from "../closed-form/prepareRestMotionProfile";
import type { IMotionProfileTransferBlock } from "./IMotionProfileTransferBlock";
import { prepareMotionTransferAtDuration } from "./prepareMotionTransferAtDuration";
import { prepareMotionTransferBlock } from "./prepareMotionTransferBlock";
import { synchronizeMotionTransferTime } from "./synchronizeMotionTransferTime";
import type { AutoMovieEngineMotionProfile } from "../../../motion/AutoMovieEngineMotionProfile";
import type { IAutoMovieEngineRefusal } from "../../../motion/IAutoMovieEngineRefusal";

/** Admit joint boundaries and synchronize the resolved transfer clocks. */
export function prepareMotionProfileTransfer(
  transfer: AutoMovieEngineMotionProfile.ITransfer,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionProfile.ITransferPlan>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionProfile.TransferRefusal> {
  const { start, duration, joints, synchronize = "time" } = transfer;
  if (joints.length === 0)
    return { success: false, type: "joints", axis: "joints", value: 0,
      feasible: { type: "range", minimum: 1, maximum: null, unit: "joints" },
      fix: "Supply at least one joint." };
  for (const [i, joint] of joints.entries()) {
    for (const cap of ["jerk", "acceleration", "rate"] as const) {
      if (joint[cap] <= 0)
        return { success: false, type: "state", axis: `joints[${i}].${cap}`,
          value: joint[cap], feasible: null, fix: "Supply a positive limit." };
    }
    for (const boundary of ["from", "to"] as const) {
      const state = joint[boundary];
      for (const quantity of ["rate", "acceleration"] as const) {
        if (Math.abs(state[quantity]) > joint[quantity])
          return { success: false, type: "state", axis: `joints[${i}].${boundary}`,
            value: state[quantity], feasible: { type: "range",
              minimum: -joint[quantity], maximum: joint[quantity],
              unit: quantity === "rate" ? "unit/s" : "unit/s²" },
            fix: `Reduce the boundary ${quantity}.` };
      }
      if (state.value < (joint.minimum ?? -Infinity) || state.value > (joint.maximum ?? Infinity))
        return { success: false, type: "bounds", axis: `joints[${i}]`, value: state.value,
          feasible: { type: "range", minimum: joint.minimum ?? null,
            maximum: joint.maximum ?? null, unit: "unit" }, fix: "Widen the joint range." };
    }
  }
  if (joints.some(({ from, to }) => from.rate || to.rate || from.acceleration || to.acceleration))
    return movingTransfer(transfer);
  const independent = joints.map((joint) =>
    prepareRestMotionProfile({
      type: "jerk-limited",
      start: 0,
      from: joint.from.value,
      to: joint.to.value,
      rate: joint.rate,
      acceleration: joint.acceleration,
      jerk: joint.jerk,
    }),
  );
  const displacement = joints.map(
    (joint) => joint.to.value - joint.from.value,
  );
  // Phase synchronization projects every moving joint's caps onto one unit path.
  const moving = joints.flatMap((joint, i) =>
    displacement[i] === 0
      ? []
      : [
          {
            rate: joint.rate / Math.abs(displacement[i]),
            acceleration: joint.acceleration / Math.abs(displacement[i]),
            jerk: joint.jerk / Math.abs(displacement[i]),
          },
        ],
  );
  const phase = synchronize === "phase" && moving.length > 0
    ? prepareRestMotionProfile({
        type: "jerk-limited",
        start: 0,
        from: 0,
        to: 1,
        rate: Math.min(...moving.map((limit) => limit.rate)),
        acceleration: Math.min(...moving.map((limit) => limit.acceleration)),
        jerk: Math.min(...moving.map((limit) => limit.jerk)),
      })
    : undefined;
  const minimum = phase?.end ?? Math.max(...independent.map((plan) => plan.end));
  if (duration !== undefined && duration < minimum)
    return { success: false, type: "duration", axis: "duration", value: duration,
      feasible: { type: "range", minimum, maximum: null, unit: "s" },
      fix: "Allow the minimum travel time." };
  const span = duration ?? minimum;
  const arrivals = independent.map((plan) => start + (synchronize === "none"
    ? Math.max(plan.end, duration ?? 0) : span));
  const readers = independent.map((plan, i) => {
    const basis = phase ?? plan;
    const interval = arrivals[i] - start;
    const scale = interval === 0 ? 0 : basis.end / interval;
    const offset = phase ? joints[i].from.value : 0;
    const gain = phase ? displacement[i] : 1;
    const begin = joints[i].from.value;
    const finish = joints[i].to.value;
    return (t: number): IAutoMovieMotionProfile.IState => {
      if (t <= start) return createStationaryMotionProfileState(begin);
      if (t >= start + interval) return createStationaryMotionProfileState(finish);
      const sample = basis.at((t - start) * scale);
      return {
        value: offset + gain * sample.value,
        rate: gain * scale * sample.rate,
        acceleration: gain * scale * scale * sample.acceleration,
      };
    };
  });
  return {
    success: true,
    value: {
      start,
      end: start + span,
      arrivals,
      at: (joint: number) => readers[joint],
    },
  };
}

/** Synchronize jerk sections without stretching the prescribed boundary derivatives. */
function movingTransfer(input: AutoMovieEngineMotionProfile.ITransfer):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionProfile.ITransferPlan>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionProfile.TransferRefusal> {
  const { joints, start, synchronize = "time", duration } = input;
  const insufficient = (value: number, minimum?: number): IAutoMovieEngineRefusal<"duration"> => ({
    success: false,
    type: "duration",
    axis: "duration",
    value,
    feasible: minimum === undefined
      ? null
      : { type: "range", minimum, maximum: null, unit: "s" },
    fix: "Allow a feasible transfer duration.",
  });
  if (synchronize === "phase") {
    const vectors = joints.map(({ from, to }) => [
      to.value - from.value,
      from.rate,
      to.rate,
      from.acceleration,
      to.acceleration,
    ]);
    const reference = vectors.findIndex((vector) =>
      vector.some((v) => v !== 0),
    );
    const axis = vectors[reference];
    const component = axis.indexOf(
      axis.reduce((a, b) => Math.abs(a) > Math.abs(b) ? a : b),
    );
    const gains = vectors.map((vector) => vector[component] / axis[component]);
    if (vectors.some((vector, i) => vector.some((v, k) =>
      Math.abs(v - gains[i] * axis[k]) > 1e-12 * Math.max(1, Math.abs(v)))))
      return { success: false, type: "phase", axis: "synchronize", value: reference,
        feasible: null, fix: "Use time synchronization for noncollinear boundaries." };
    const cap = (key: "rate" | "acceleration" | "jerk") => Math.min(...joints.map(
      (joint, i) => gains[i] === 0 ? Infinity : joint[key] / Math.abs(gains[i])));
    const source = joints[reference];
    const combined = {
      ...source,
      from: { ...source.from, value: 0 },
      to: { ...source.to, value: axis[0] },
      rate: cap("rate"),
      acceleration: cap("acceleration"),
      jerk: cap("jerk"),
    };
    const block = prepareMotionTransferBlock(combined);
    if (!block || (duration !== undefined && duration < block.fastest.end))
      return insufficient(duration ?? 0, block?.fastest.end);
    const interval = synchronizeMotionTransferTime(
      [block],
      duration ?? 0,
    );
    const plan = prepareMotionTransferAtDuration(
      combined,
      block,
      interval,
    );
    if (!plan) return insufficient(interval);
    const origins = joints.map((joint) => joint.from.value);
    for (const [i, joint] of joints.entries()) {
      const a = origins[i] + gains[i] * plan.minimum;
      const b = origins[i] + gains[i] * plan.maximum;
      const failure = transferBounds(joint, i, Math.min(a, b), Math.max(a, b));
      if (failure) return failure;
    }
    const end = start + plan.end;
    const from = joints.map((joint) => ({ ...joint.from }));
    const to = joints.map((joint) => ({ ...joint.to }));
    return {
      success: true,
      value: {
        start,
        end,
        arrivals: joints.map(() => end),
        at: (i) => (t) => {
          if (t <= start) return { ...from[i] };
          if (t >= end) return { ...to[i] };
          const s = plan.at(t - start);
          return {
            value: origins[i] + gains[i] * s.value,
            rate: gains[i] * s.rate,
            acceleration: gains[i] * s.acceleration,
          };
        },
      },
    };
  }
  const independent: IMotionProfileTransferBlock[] = [];
  for (const joint of joints) {
    const block = prepareMotionTransferBlock(joint);
    if (!block) return insufficient(duration ?? 0);
    independent.push(block);
  }
  const minimum = Math.max(...independent.map((block) => block.fastest.end));
  if (duration !== undefined && duration < minimum) return insufficient(duration, minimum);
  const common = synchronize === "time"
    ? synchronizeMotionTransferTime(
        independent,
        duration ?? minimum,
      )
    : undefined;
  const arrivals: number[] = [];
  const readers: Array<(t: number) => IAutoMovieMotionProfile.IState> = [];
  for (const [i, joint] of joints.entries()) {
    const block = independent[i];
    const interval = common ?? synchronizeMotionTransferTime([block], duration ?? 0);
    const plan = prepareMotionTransferAtDuration(
      joint,
      block,
      interval,
    );
    if (!plan) return insufficient(interval);
    const failure = transferBounds(joint, i, plan.minimum, plan.maximum);
    if (failure) return failure;
    const arrival = start + interval;
    arrivals.push(arrival);
    readers.push((t) => plan.at(t >= arrival ? interval : t - start));
  }
  return {
    success: true,
    value: {
      start,
      end: Math.max(...arrivals),
      arrivals,
      at: (i) => readers[i],
    },
  };
}

function transferBounds(joint: AutoMovieEngineMotionProfile.ITransferJoint, index: number,
  minimum: number, maximum: number): IAutoMovieEngineRefusal<"bounds"> | undefined {
  const below = minimum < (joint.minimum ?? -Infinity);
  if (!below && maximum <= (joint.maximum ?? Infinity)) return undefined;
  return {
    success: false,
    type: "bounds",
    axis: `joints[${index}]`,
    value: below ? minimum : maximum,
    feasible: {
      type: "range",
      minimum: joint.minimum ?? null,
      maximum: joint.maximum ?? null,
      unit: "unit",
    },
    fix: "Widen the joint range.",
  };
}
