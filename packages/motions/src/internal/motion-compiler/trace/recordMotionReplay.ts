import type {
  IAutoMovieMotionBinding,
  IAutoMovieMotionEmitOutput,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionPlan,
} from "@automovie/interface";

import type { IMotionReplay } from "./IMotionReplay";
import { copyMotionReplayData } from "./copyMotionReplayData";
import { motionTraceText } from "./motionTraceText";

/** Bind plain data once and sample only the explicitly requested film seconds. */
export function recordMotionReplay(
  plan: IAutoMovieMotionPlan,
  inputs: Pick<IMotionReplay, "bindings" | "humans" | "times" | "subscribed">,
  contexts?: ReadonlyMap<string, IAutoMovieMotionHumanActionContext>,
): IMotionReplay {
  const bindings: IMotionReplay["bindings"] = copyMotionReplayData(
    inputs.bindings,
  );
  const humans: IMotionReplay["humans"] = copyMotionReplayData(inputs.humans);
  const times: readonly number[] = copyMotionReplayData(inputs.times);
  const environment: IAutoMovieMotionBinding[] = [...bindings];
  for (const { name, binding } of humans ?? []) {
    const context: IAutoMovieMotionHumanActionContext | undefined = contexts?.get(
      name,
    );
    if (context === undefined)
      throw new TypeError(`Motion replay needs the context for ${name}.`);
    environment.push({ type: "human", name, binding, context });
  }
  const events: string[] = [];
  const refusals: string[] = [];
  const slots: string[] = [];
  const contacts: string[] = [];
  const result: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind(
    environment,
    inputs.subscribed
      ? (event: IAutoMovieMotionEmitOutput): void => {
          events.push(motionTraceText(event));
        }
      : undefined,
  );
  for (const output of result.value ?? []) {
    const { occurrence, type }: typeof output = output;
    if (output.type === "emit" || output.type === "scalar") {
      slots.push(motionTraceText(output));
      continue;
    }
    if (output.type === "track" || output.type === "clock") {
      const samples: unknown[] = times.map((time: number): unknown =>
        output.type === "track"
          ? output.value.at(time)
          : output.value.time(time),
      );
      slots.push(motionTraceText({ output, samples }));
      continue;
    }
    if (!output.value.success)
      for (const error of output.value.errors)
        refusals.push(motionTraceText({ occurrence, error }));
    if (output.type === "human") {
      const motion: IAutoMovieMotionHumanPrepared | null = output.value.value;
      slots.push(
        motionTraceText({
          type,
          occurrence,
          success: output.value.success,
          end: motion?.end,
          events: motion?.events,
        }),
      );
      if (motion !== null)
        for (const contact of motion.contacts) {
          const { part, kind, support, region, start, end }: typeof contact = contact;
          contacts.push(
            motionTraceText({
              type,
              occurrence,
              part,
              kind,
              support,
              region,
              start: start * motion.end,
              end: end * motion.end,
            }),
          );
        }
      continue;
    }
    if (!output.value.success) {
      slots.push(motionTraceText({ type, occurrence, success: false }));
      continue;
    }
    if (output.type === "flightImpact" && output.value.value !== null) {
      const { id, time }: typeof output.value.value = output.value.value;
      contacts.push(
        motionTraceText({ occurrence, id, start: time, end: time }),
      );
    }
    if (
      output.type === "flightLaunch" ||
      output.type === "flightContinuation" ||
      output.type === "frame"
    ) {
      const reader: typeof output.value.value = output.value.value;
      const samples: unknown[] = times.map((time: number): unknown =>
        reader?.at(time),
      );
      slots.push(motionTraceText({ output, samples }));
    } else slots.push(motionTraceText(output));
  }
  if (!result.success)
    for (const error of result.errors) refusals.push(motionTraceText(error));
  return {
    bindings,
    humans,
    times,
    subscribed: inputs.subscribed,
    events,
    refusals,
    slots,
    contacts,
  };
}
