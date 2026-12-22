import { AutoMovieRenderFrameGrid } from "@automovie/render";

import type { ITake } from "../takes/structures/ITake";
import { sameReading as same } from "./sameReading";

/**
 * Compare two recordings of one prepared take at every second they share.
 *
 * After Unreal Engine's `FAnimNode_RigLogic_Evaluate_CachedAndUncachedAgree`
 * (`RigLogicModule/Private/Tests/AnimNode_RigLogic_Test.cpp`), a reading
 * reused from the prepared performance must equal the reading it replaces.
 * Every frame of the sparser recording that falls on the denser recording's
 * clock, including the exact end of a duration that is not a whole number of
 * frames, must hold the same packed placements and the same face, textile,
 * cloth, water and spray samples. Data recorded once per take must be equal. A second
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
  const fixedMismatch: string | undefined = differingFixed(dense, sparse);
  if (fixedMismatch !== undefined) {
    differ(fixedMismatch, 0, 0);
    return comparison;
  }
  const width: number = dense.track.frames === 0 ? 0 : dense.track.values.length / dense.track.frames;
  if (sparse.track.frames !== 0 && sparse.track.values.length / sparse.track.frames !== width) {
    differ("width", 0, 0);
    return comparison;
  }
  const denser: Map<string, IChannel> = samples(dense);
  const sparser: Map<string, IChannel> = samples(sparse);
  if (!sameChannelOrder(denser, sparser)) {
    differ("surfaces", 0, 0);
    return comparison;
  }
  // The resting water under a spray is stored once for every frame.
  const pairs: IPairedChannel[] = [];
  for (const [name, denseChannel] of denser) {
    const sparseChannel: IChannel = sparser.get(name)!;
    const still: boolean =
      denseChannel.water &&
      denseChannel.list.length === 1 &&
      sparseChannel.list.length === 1;
    pairs.push({
      name,
      water: denseChannel.water,
      still,
      dense: denseChannel.list,
      sparse: sparseChannel.list,
    });
  }
  for (let i: number = 0; i < pairs.length; ++i) {
    const pair: IPairedChannel = pairs[i]!;
    if (pair.dense.length !== dense.track.frames && !pair.still) {
      differ(pair.name, pair.dense.length, 0);
      return comparison;
    }
  }
  for (let i: number = 0; i < pairs.length; ++i) {
    const pair: IPairedChannel = pairs[i]!;
    if (pair.sparse.length !== sparse.track.frames && !pair.still) {
      differ(pair.name, pair.sparse.length, 0);
      return comparison;
    }
  }
  const at: Map<number, number> = new Map();
  for (let frame: number = 0; frame < dense.track.frames; ++frame)
    at.set(AutoMovieRenderFrameGrid.time(frame, dense.duration, dense.track.fps), frame);
  const denseValues = dense.track.values;
  const sparseValues = sparse.track.values;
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
    const denseBase: number = match * width;
    const sparseBase: number = frame * width;
    for (let k: number = 0; k < width; ++k)
      if (denseValues[denseBase + k] !== sparseValues[sparseBase + k]) return "track";
    for (let i: number = 0; i < pairs.length; ++i) {
      const pair: IPairedChannel = pairs[i]!;
      const denseIndex: number = pair.still ? 0 : match;
      const sparseIndex: number = pair.still ? 0 : frame;
      if (pair.water) {
        if (
          !sameWaterSurface(
            pair.dense[denseIndex] as ITake.IWater["surfaces"][number],
            denseIndex,
            pair.sparse[sparseIndex] as ITake.IWater["surfaces"][number],
            sparseIndex,
          )
        )
          return pair.name;
      } else if (!same(pair.dense[denseIndex], pair.sparse[sparseIndex])) {
        return pair.name;
      }
    }
    return undefined;
  }
}

interface IChannel {
  water: boolean;
  list: readonly unknown[];
}

interface IPairedChannel {
  name: string;
  water: boolean;
  still: boolean;
  dense: readonly unknown[];
  sparse: readonly unknown[];
}

function differingFixed(dense: ITake, sparse: ITake): string | undefined {
  if (!same(dense.track.orders, sparse.track.orders)) return "orders";
  if (!same(dense.track.attachments, sparse.track.attachments)) return "attachments";
  if (!same(dense.figures, sparse.figures)) return "figures";
  if (!same(dense.props, sparse.props)) return "props";
  if (!same(dense.timeline, sparse.timeline)) return "timeline";
  if (!same(dense.fractures, sparse.fractures)) return "fractures";
  if (!sameTopology(dense, sparse)) return "topology";
  return undefined;
}

function sameTopology(dense: ITake, sparse: ITake): boolean {
  if (!sameSurfaceTopologies(dense.textiles, sparse.textiles)) return false;
  if (dense.cloth === undefined || sparse.cloth === undefined) {
    if (dense.cloth !== sparse.cloth) return false;
  } else if (
    !Object.is(dense.cloth.subject, sparse.cloth.subject) ||
    !same(dense.cloth.topology, sparse.cloth.topology)
  ) {
    return false;
  }
  return sameSurfaceTopologies(dense.water, sparse.water);
}

function sameSurfaceTopologies(
  a: readonly { subject: string; topology: unknown }[] | undefined,
  b: readonly { subject: string; topology: unknown }[] | undefined,
): boolean {
  if (a === undefined || b === undefined) return a === b;
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (!Object.is(a[i]!.subject, b[i]!.subject) || !same(a[i]!.topology, b[i]!.topology))
      return false;
  return true;
}

function sameChannelOrder(
  denser: ReadonlyMap<string, IChannel>,
  sparser: ReadonlyMap<string, IChannel>,
): boolean {
  if (denser.size !== sparser.size) return false;
  const sparseKeys: IterableIterator<string> = sparser.keys();
  for (const denseKey of denser.keys()) {
    const next = sparseKeys.next();
    if (next.done || denseKey !== next.value) return false;
  }
  return true;
}

/**
 * A water surface's step counts the frames of its own recording, so it must
 * equal the frame it is stored at, and every remaining property must match.
 */
function sameWaterSurface(
  a: ITake.IWater["surfaces"][number],
  aFrame: number,
  b: ITake.IWater["surfaces"][number],
  bFrame: number,
): boolean {
  if ((a.step === aFrame) !== (b.step === bFrame)) return false;
  const aRecord = a as unknown as Record<string, unknown>;
  const bRecord = b as unknown as Record<string, unknown>;
  const keys: string[] = Object.keys(aRecord);
  if (keys.length !== Object.keys(bRecord).length) return false;
  for (let i: number = 0; i < keys.length; ++i) {
    const key: string = keys[i]!;
    if (key === "step") continue;
    if (!Object.hasOwn(bRecord, key) || !same(aRecord[key], bRecord[key])) return false;
  }
  return Object.hasOwn(bRecord, "step");
}

/** Every list sampled on the recording's clock, by channel. */
function samples({ faces, textiles, cloth, water }: ITake): Map<string, IChannel> {
  const map: Map<string, IChannel> = new Map();
  for (const face of faces ?? [])
    map.set("face:" + face.subject, { water: false, list: face.frames });
  if (textiles !== undefined)
    for (let i: number = 0; i < textiles.length; ++i) {
      const textile = textiles[i]!;
      map.set("textile:" + textile.subject, { water: false, list: textile.frames });
    }
  if (cloth !== undefined) map.set("cloth", { water: false, list: cloth.frames });
  if (water !== undefined) {
    for (let i: number = 0; i < water.length; ++i) {
      const basin = water[i]!;
      map.set("water:" + basin.subject, { water: true, list: basin.surfaces });
    }
    for (let i: number = 0; i < water.length; ++i) {
      const basin = water[i]!;
      if (basin.spray !== undefined)
        map.set("spray:" + basin.subject, { water: false, list: basin.spray });
    }
  }
  return map;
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
     * `track`, `face:<subject>`, `textile:<subject>`, `cloth`,
     * `water:<subject>`, `spray:<subject>`, or the name of a part recorded once.
     */
    channel: string;

    /** The frame of the sparser recording, or the length of a list that lacks one. */
    frame: number;

    /** Its presentation second. */
    seconds: number;
  }
}
