import {
  AutoMovieGeometryRandom as Random,
  AutoMovieGeometryMotionSampling as Sampling,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanLayerAffect,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
  IAutoMovieMotionHumanPulses as Pulses,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IHumanLayer } from "./IHumanLayer";
import type { ILayerSpan } from "./ILayerSpan";
import { layerShare } from "./layerShare";
import { prepareSteps } from "./prepareSteps";
import { pulseSteps } from "./pulseSteps";

/** Prepare the displays of one affect layer as angles added over the action. */
export function prepareAffect(
  { performer, seed, span, interval }: prepareAffect.IProps,
): IAutoMovieResult<IHumanLayer, Registry.IRelative<string>, null> {
  const { index, layer: { displays }, onsets, start, end, fade } = span;
  const { share } = Sampling.prepareMinimumJerk();
  const bones: Bone[] = [];
  const pulses: IPulse[] = [];
  const keys: Set<number> = new Set([start, end]);
  for (const [d, display] of displays.entries()) {
    const { name, duration, amplitude } = display;
    const onset: number = onsets[d]!;
    const stop: number = onset + duration;
    const path: readonly (string | number)[] = [
      "performers",
      performer,
      "layers",
      index,
      "displays",
      d,
    ];
    if (
      fade === 0 &&
      ((onset < start &&
      start > interval.start) ||
      (stop > end &&
      end < interval.end))
    )
      return motionFailure("motion.layer", "timing", name, "a window that holds the display, or a fade",
        `The window of ${performer}'s "${name}" would cut it off at a stroke.`, path);
    for (const [p, { angles, pattern }] of display.pulses.entries()) {
      const steps: ReturnType<typeof pulseSteps> = pulseSteps(
        pattern,
        duration,
        amplitude,
        seed === undefined
          ? null
          : Random.createRandom(
              Random.deriveSeed(
                String(seed),
                performer,
                "affect",
                ...(display.seed === undefined ? [name, String(onset)] : [display.seed]),
                String(p),
              ),
            ),
      );
      if ("field" in steps)
        return motionFailure("motion.layer", "parameter", steps.field, steps.expected,
          `The "${name}" of ${performer} has a pattern that no body can play.`,
          [...path, "pulses", p, "pattern", steps.field]);
      const read: (second: number) => number = prepareSteps(steps);
      const envelope: Context.IData<Pulses.IEnvelope> | undefined =
        pattern.type === "train" ? pattern.envelope : undefined;
      function value(second: number): number {
        const u: number = second - onset;
        const grown: number = envelope
          ? share(u / (envelope.rise * duration)) * share((duration - u) / (envelope.fall * duration))
          : 1;
        return amplitude * grown * read(u);
      }
      pulses.push({
        onset,
        end: stop,
        value,
        angles: angles.map((angle) => {
          if (!bones.includes(angle.bone)) bones.push(angle.bone);
          return { slot: bones.indexOf(angle.bone), angle };
        }),
      });
      for (const step of steps) for (
        const at of
        [onset + step.start, onset + step.end]
      )
        if (at > start && at < end) keys.add(at);
    }
  }
  return { success: true, value: {
    performer, start, end, yields: false,
    keys: [...keys].sort((a, b) => a - b),
    at: (second) => {
      const shown: number = layerShare(span, second);
      const sums: { flexion: number; abduction: number; twist: number }[] =
        bones.map(() => ({ flexion: 0, abduction: 0, twist: 0 }));
      if (shown > 0) for (const { onset, end: stop, angles, value } of pulses) {
        if (second <= onset || second >= stop) continue;
        const size: number = shown * value(second);
        for (const { slot, angle: { x = 0, y = 0, z = 0 } } of angles) {
          const sum = sums[slot]!;
          sum.flexion += size * x;
          sum.abduction += size * y;
          sum.twist += size * z;
        }
      }
      return { joints: bones.map((bone, i) => ({ bone, ...sums[i]! })), pelvis: { x: 0, y: 0, z: 0 } };
    },
  } };
}

export namespace prepareAffect {
  export interface IProps {
    readonly performer: string;
    readonly seed?: number | string;
    readonly span: ILayerSpan & { readonly layer: Context.IData<IAutoMovieMotionHumanLayerAffect> };
    readonly interval: IAutoMovieMotionInterval;
  }
}

interface IPulse {
  readonly onset: number;
  readonly end: number;
  readonly angles: readonly { readonly slot: number; readonly angle: Context.IData<Pulses.IBone> }[];
  value(second: number): number;
}
