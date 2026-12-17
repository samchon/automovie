import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";
import { AutoMovieRenderFrameGrid } from "@automovie/render";

import { SCENE_FPS } from "../scenes/SCENE_FPS";
import type { checkSceneTakes } from "./checkSceneTakes";
import { compareReadOrders } from "./compareReadOrders";

/**
 * Judge that a played take reads the same at a film second whatever was read
 * before it, as scrubbing, resuming a render and sharing a scene between
 * workers require.
 */
export namespace checkReadOrder {
  /** A channel that the product declares to be simulated forward in time. */
  export interface IException {
    /** The scene's id. */
    scene: string;

    /** The channel, as a verdict names it. */
    channel: string;

    /** Why its reading may depend on the read before it. */
    reason: string;
  }

  /**
   * The channels excused from the check. An entry whose channel reads the same
   * in every order fails the check until it is removed. Repair the reader of a
   * scene that fails; never add it here to pass.
   */
  export const SIMULATED: readonly IException[] = [];

  /**
   * Read every pose, prop frame, articulation state and soft material of a
   * played performance in three orders.
   *
   * @param played The take and its prepared performance.
   * @returns Why a channel fails, one per line, or null when none does.
   */
  export function read(
    { scene, composition, performance, baked }: checkSceneTakes.IPlayed,
  ): string | null {
    const channels: Map<string, compareReadOrders.IChannel> = new Map();
    const grips: Map<string, number[]> = new Map();
    for (const { subject } of composition.performers) {
      const edges: number[] = [];
      for (const segment of [...performance.segments(subject), ...performance.overlays(subject)]) {
        edges.push(segment.entryTime, segment.end);
        for (const { support, start, end } of segment.motion.contacts) {
          const window: number[] = [start, end].map((share: number): number => film(segment, share));
          edges.push(...window);
          if (support.kind !== "prop") continue;
          const held: number[] | undefined = grips.get(support.subject);
          if (held === undefined) grips.set(support.subject, window);
          else held.push(...window);
        }
      }
      channels.set(`pose:${subject}`, { read: performance.pose(subject), edges });
    }
    for (const { subject } of composition.objects ?? []) {
      const edges: readonly number[] = grips.get(subject) ?? [];
      channels.set(`prop:${subject}`, { read: performance.prop(subject), edges });
      channels.set(`state:${subject}`, { read: performance.state(subject), edges });
    }
    for (const { subject } of baked.textiles ?? []) {
      const soft = performance.soft(subject);
      if (soft.value === null) return `${scene.id}: ${subject} has no soft reader`;
      channels.set(`soft:${subject}`, { read: soft.value });
    }
    return judge(scene.id, channels, performance.end);
  }

  /**
   * Read named channels in three orders and judge them against the excused
   * ones.
   *
   * @param scene The scene's id, which names the verdict and fixes the shuffle.
   * @param channels The live channels.
   * @param end The film's last second.
   * @param excused The channels declared simulated.
   * @returns Why a channel or an excuse fails, one per line, or null.
   */
  export function judge(
    scene: string,
    channels: ReadonlyMap<string, compareReadOrders.IChannel>,
    end: number,
    excused: readonly IException[] = SIMULATED,
  ): string | null {
    const last: number = AutoMovieRenderFrameGrid.last(end, SCENE_FPS);
    const clock: number[] = Array.from(
      { length: last + 1 },
      (_: unknown, frame: number): number => AutoMovieRenderFrameGrid.time(frame, end, SCENE_FPS),
    );
    const mismatches: Map<string, compareReadOrders.IMismatch> = compareReadOrders(channels, clock, end, scene);
    const listed: Set<string> = new Set(
      excused.filter((entry: IException): boolean => entry.scene === scene).map(({ channel }) => channel),
    );
    const failures: string[] = [];
    for (const [channel, { order, seconds, previous }] of mismatches)
      if (!listed.has(channel))
        failures.push(
          `${scene}: ${channel} differs from its forward reading in ${order} order ` +
            `at ${seconds} s, read after ${previous} s`,
        );
    for (const channel of listed)
      if (!mismatches.has(channel))
        failures.push(`${scene}: ${channel} reads the same in every order; remove it from checkReadOrder.SIMULATED`);
    return failures.length === 0 ? null : failures.join("\n");
  }

  /** The film second of a share of a segment. */
  function film(segment: IAutoMovieMotionHumanSegment, share: number): number {
    return segment.offset + share * segment.motion.end;
  }
}
