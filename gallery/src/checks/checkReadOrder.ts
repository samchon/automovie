import { AutoMovieRenderFrameGrid } from "@automovie/render";

import { SCENE_FPS } from "../scenes/SCENE_FPS";
import { readPerformance } from "../takes/package/readPerformance";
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
   * Read a played performance in three orders: everything its sample returns,
   * each performer's whole row by itself so a verdict names it, and the prop
   * frames, articulation states and soft particles that the sample leaves to
   * their own readers.
   *
   * @param played The take and its prepared performance.
   * @returns Why a channel fails, one per line, or null when none does.
   */
  export function read(
    { scene, composition, performance, baked }: checkSceneTakes.IPlayed,
  ): string | null {
    const channels: Map<string, compareReadOrders.IChannel> = new Map();
    const grips: Map<string, number[]> = new Map();
    const every: number[] = [];
    for (const { subject } of composition.performers) {
      const edges: number[] = [];
      for (const action of readPerformance.actions(performance, subject)) {
        edges.push(action.entry, action.interval.end);
      }
      for (const contact of performance.contacts) {
        if (contact.performer !== subject) continue;
        const window: number[] = [contact.start, contact.end];
        edges.push(...window);
        if (contact.support.kind !== "prop") continue;
        const held: number[] | undefined = grips.get(contact.support.subject);
        if (held === undefined) grips.set(contact.support.subject, window);
        else held.push(...window);
      }
      every.push(...edges);
      channels.set(`performer:${subject}`, {
        read: (filmSecond: number) => readPerformance.subject(performance, subject, filmSecond),
        edges,
      });
    }
    channels.set("sample", {
      read: (filmSecond: number) => {
        const { performers: _rows, ...shared } = readPerformance.sample(performance, filmSecond);
        return shared;
      },
      edges: every,
    });
    // @todo `IAutoMoviePerformanceReader.ISample` returns no prop frame, joint
    // state or soft particle. Once it does, the "sample" channel reads them and
    // the two loops below go.
    for (const { subject } of composition.objects ?? []) {
      const edges: readonly number[] = grips.get(subject) ?? [];
      channels.set(`prop:${subject}`, {
        read: readPerformance.prop(performance, subject),
        edges,
      });
      channels.set(`state:${subject}`, {
        read: readPerformance.state(performance, subject),
        edges,
      });
    }
    for (const { subject } of baked.textiles ?? []) {
      const probe = performance.soft(subject, { filmSecond: performance.interval.start });
      if (!probe.success) return `${scene.id}: ${subject} has no soft reader`;
      channels.set(`soft:${subject}`, {
        read: (filmSecond: number) => {
          const res = performance.soft(subject, { filmSecond });
          if (!res.success) throw new Error(res.errors.map((error) => error.reason).join("\n"));
          return res.value;
        },
      });
    }
    return judge(scene.id, channels, performance.interval.end);
  }

  /**
   * Read named channels in three orders and judge them against the excused
   * ones.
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
}
