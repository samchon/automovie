import { AutoMovieRenderFrameGrid } from "@automovie/render";

import type { ITake } from "../takes/structures/ITake";

/**
 * Compare two recordings of one prepared take at every second they share.
 *
 * After Unreal Engine's `FAnimNode_RigLogic_Evaluate_CachedAndUncachedAgree`
 * (`RigLogicModule/Private/Tests/AnimNode_RigLogic_Test.cpp`), a reading
 * reused from the prepared performance must equal the reading it replaces.
 * Every frame of the sparser recording that falls on the denser recording's
 * clock, including the exact end of a duration that is not a whole number of
 * frames, must hold the same packed placements and the same textile, cloth,
 * water and spray samples. Data recorded once per take must be equal. A second
 * the denser clock does not present, or a list that lacks a frame, is
 * reported, never skipped.
 *
 * Sampled warnings are left out: each names the first second its own rate
 * observed.
 *
 * @param dense The recording at the higher rate, such as the film rate.
 * @param sparse The recording at the lower rate, such as the scene rate.
 * @returns The compared frames and every differing frame's first channel.
 */
export function compareTakeRates(dense: ITake, sparse: ITake): compareTakeRates.IComparison {
  const comparison: compareTakeRates.IComparison = { compared: 0, mismatches: 0 };
  const differ = (channel: string, frame: number, seconds: number): void => {
    ++comparison.mismatches;
    comparison.first ??= { channel, frame, seconds };
  };
  if (!Object.is(dense.duration, sparse.duration)) {
    differ("duration", 0, sparse.duration);
    return comparison;
  }
  const left: IFixed = fixed(dense);
  const right: IFixed = fixed(sparse);
  for (const channel of Object.keys(left) as (keyof IFixed)[])
    if (!same(left[channel], right[channel])) {
      differ(channel, 0, 0);
      return comparison;
    }
  const width: number = dense.track.frames === 0 ? 0 : dense.track.values.length / dense.track.frames;
  if (sparse.track.frames !== 0 && sparse.track.values.length / sparse.track.frames !== width) {
    differ("width", 0, 0);
    return comparison;
  }
  const denser: Map<string, readonly unknown[]> = samples(dense);
  const sparser: Map<string, readonly unknown[]> = samples(sparse);
  if (!same([...denser.keys()], [...sparser.keys()])) {
    differ("surfaces", 0, 0);
    return comparison;
  }
  // The resting water under a spray is stored once for every frame.
  const once = (channel: string): boolean =>
    channel.startsWith("water:") && denser.get(channel)!.length === 1 && sparser.get(channel)!.length === 1;
  for (const [lists, frames] of [[denser, dense.track.frames], [sparser, sparse.track.frames]] as const)
    for (const [channel, list] of lists)
      if (list.length !== frames && !once(channel)) {
        differ(channel, list.length, 0);
        return comparison;
      }
  const at: Map<number, number> = new Map();
  for (let frame: number = 0; frame < dense.track.frames; ++frame)
    at.set(AutoMovieRenderFrameGrid.time(frame, dense.duration, dense.track.fps), frame);
  for (let frame: number = 0; frame < sparse.track.frames; ++frame) {
    const seconds: number = AutoMovieRenderFrameGrid.time(frame, sparse.duration, sparse.track.fps);
    const match: number | undefined = at.get(seconds);
    if (match === undefined) {
      differ("clock", frame, seconds);
      continue;
    }
    ++comparison.compared;
    const channel: string | undefined = differing(frame, match);
    if (channel !== undefined) differ(channel, frame, seconds);
  }
  return comparison;

  function differing(frame: number, match: number): string | undefined {
    for (let k: number = 0; k < width; ++k)
      if (dense.track.values[match * width + k] !== sparse.track.values[frame * width + k]) return "track";
    for (const [channel, list] of denser) {
      const still: boolean = once(channel);
      if (!same(list[still ? 0 : match], sparser.get(channel)![still ? 0 : frame])) return channel;
    }
    return undefined;
  }
}

/** The parts of a take recorded once, whatever the rate. */
interface IFixed extends Pick<ITake, "figures" | "props" | "timeline" | "garment" | "fractures"> {
  orders: ITake["track"]["orders"];
  attachments: ITake["track"]["attachments"];
  topology: unknown;
}

function fixed({ figures, props, timeline, garment, fractures, track, textiles, cloth, water }: ITake): IFixed {
  return {
    orders: track.orders, attachments: track.attachments, figures, props, timeline, garment, fractures,
    topology: [textiles, cloth === undefined ? undefined : [cloth], water]
      .map((surfaces) => surfaces?.map(({ subject, topology }) => ({ subject, topology }))),
  };
}

/** Every list sampled on the recording's clock, by channel. */
function samples({ textiles, cloth, water }: ITake): Map<string, readonly unknown[]> {
  return new Map<string, readonly unknown[]>([
    ...(textiles ?? []).map(({ subject, frames }): [string, readonly unknown[]] => ["textile:" + subject, frames]),
    ...(cloth === undefined ? [] : [["cloth", cloth.frames] as [string, readonly unknown[]]]),
    // A surface's step counts the frames of its own recording, so it must
    // equal the frame it is stored at, and the rest must equal the other rate.
    ...(water ?? []).map(({ subject, surfaces }): [string, readonly unknown[]] =>
      ["water:" + subject, surfaces.map(({ step, ...surface }, frame) => ({ ...surface, ordered: step === frame }))]),
    ...(water ?? []).flatMap(({ subject, spray }): [string, readonly unknown[]][] =>
      spray === undefined ? [] : [["spray:" + subject, spray]]),
  ]);
}
export namespace compareTakeRates {
  /** How two recordings agree. */
  export interface IComparison {
    /** Frames of the sparser recording found on the denser clock. */
    compared: number;

    /** Frames that differ or fall off the denser clock. */
    mismatches: number;

    /** The first differing frame of the sparser recording. */
    first?: IMismatch;
  }

  /** A differing frame and the first channel that differs. */
  export interface IMismatch {
    /**
     * `track`, `textile:<subject>`, `cloth`, `water:<subject>`,
     * `spray:<subject>`, or the name of a part recorded once.
     */
    channel: string;

    /** The frame of the sparser recording, or the length of a list that lacks one. */
    frame: number;

    /** Its presentation second. */
    seconds: number;
  }
}

/** Exact structural equality: numbers by bits, so -0 and 0 differ. */
function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
    if (!ArrayBuffer.isView(a) || !ArrayBuffer.isView(b) || a.constructor !== b.constructor) return false;
    const x = a as unknown as ArrayLike<unknown>;
    const y = b as unknown as ArrayLike<unknown>;
    if (x.length !== y.length) return false;
    for (let k: number = 0; k < x.length; ++k) if (!Object.is(x[k], y[k])) return false;
    return true;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys: string[] = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const key of keys)
    if (!Object.hasOwn(b, key) ||
        !same((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])) return false;
  return true;
}
