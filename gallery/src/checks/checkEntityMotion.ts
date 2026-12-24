import { AutoMovieRenderFrameGrid } from "@automovie/render";
import assert from "node:assert/strict";

import { SCENES } from "../scenes/SCENES";
import { SCENE_FPS } from "../scenes/SCENE_FPS";
import type { IScene } from "../scenes/structures/IScene";
import { TakeCompute } from "../takes/package/TakeCompute";
import { takeEntityMotion } from "../takes/package/takeEntityMotion";
import type { checkSceneTakes } from "./checkSceneTakes";
import { measureStoredTurns } from "./measureStoredTurns";

/**
 * Hold everything an entity study moves to the bound that any motion keeps, whatever
 * law moves it: no part, surface or droplet jumps from one place to another.
 *
 * A thing that moves covers less ground in less time. One that jumps covers the same
 * ground however short the time, so each interval between stored frames is halved
 * toward the half where the thing goes farther, and the last halvings must shrink its
 * way. That bound needs no speed limit for any kind of thing.
 *
 * A joint must also turn by less than half a turn between two stored frames, because
 * the player shows no more.
 *
 * @todo The compiler audits only people. Once its audit reads contacts, clearance and
 *   custody of every subject, it judges these studies and this search goes.
 */
export namespace checkEntityMotion {
  /** Every take of every entity study. */
  export const READERS: readonly checkSceneTakes.ITrackReader[] = SCENES.filter(
    ({ composition }: IScene): boolean => composition?.entityMotion !== undefined,
  ).map(({ id, takes }: IScene): checkSceneTakes.ITrackReader => ({
    scene: id,
    takes: takes.map((_: IScene.ITake, index: number): number => index),
    readTrack: ({ composition, compiler }): number => {
      const motion = composition.entityMotion!;
      const { live, turns } = takeEntityMotion(composition, motion, TakeCompute.PROP, false, undefined, undefined, compiler);
      const failures: string[] = [];
      let judged: number = 0;
      for (const [channel, read] of live) {
        const { moved, jumps } = search(read, motion.end);
        if (moved) ++judged;
        failures.push(...jumps.map(({ name, seconds, step }: IJump): string =>
          `${channel}${name} jumps by ${step} at ${seconds} s`));
      }
      for (const [subject, read] of turns)
        failures.push(...measureStoredTurns(read, motion.end).map((line: string): string => `${id}: ${subject} ${line}`));
      assert.equal(failures.length, 0, failures.join("\n"));
      return judged;
    },
  }));

  /** One jump. */
  export interface IJump {
    /** The path of what jumps inside the channel's value. */
    name: string;

    /** The film second before which it happens. */
    seconds: number;

    /** Its size: metres of a place, or the distance between two unit quaternions. */
    step: number;
  }

  /** What one channel did. */
  export interface IReport {
    /** Whether anything in it moved. */
    moved: boolean;

    /** The first jump of each thing that jumps. */
    jumps: IJump[];
  }

  /**
   * Look for jumps in one live channel, between every two stored frames.
   *
   * @param read The channel's value at a film second.
   * @param end The end of the study in seconds.
   * @returns Whether it moved, and what jumped.
   */
  export function search(read: (seconds: number) => unknown, end: number): IReport {
    const jumps: Map<string, IJump> = new Map();
    let moved: boolean = false;
    let from: IShown = shown(read, 0);
    const last: number = AutoMovieRenderFrameGrid.last(end, SCENE_FPS);
    for (let frame: number = 1; frame <= last; ++frame) {
      const to: IShown = shown(read, AutoMovieRenderFrameGrid.time(frame, end, SCENE_FPS));
      const moving: IMoving[] = [];
      for (const [name, value] of to.places) {
        // A droplet that was not there yet did not move.
        const before: readonly number[] | undefined = from.places.get(name);
        if (before === undefined || distance(before, value) === 0) continue;
        moved = true;
        if (!jumps.has(name)) moving.push({ name, steps: [] });
      }
      for (const jump of narrow(read, from, to, moving, HALVINGS)) jumps.set(jump.name, jump);
      from = to;
    }
    return { moved, jumps: [...jumps.values()] };
  }
}

/** Halvings of a stored interval, down to its thousandth part. */
const HALVINGS: number = 10;

/** The last halvings, over which a moving thing's way falls to an eighth. */
const LAST: number = 3;

/** The least jump a picture can show: a tenth of a millimetre, or as much of a unit quaternion. */
const VISIBLE: number = 1e-4;

/** What a channel shows at one second. */
interface IShown {
  readonly seconds: number;

  /** Places as triples of metres and rotations as quaternions, by their path in the value. */
  readonly places: ReadonlyMap<string, readonly number[]>;
}

/** A thing followed into the half where it goes farther. */
interface IMoving {
  readonly name: string;

  /** Its way in each interval so far, the widest interval first. */
  readonly steps: readonly number[];
}

function narrow(
  read: (seconds: number) => unknown,
  from: IShown,
  to: IShown,
  moving: readonly IMoving[],
  halvings: number,
): checkEntityMotion.IJump[] {
  if (moving.length === 0) return [];
  if (halvings === 0)
    return moving.flatMap(({ name, steps }: IMoving): checkEntityMotion.IJump[] => {
      const step: number = steps.at(-1)!;
      return step > VISIBLE && step > steps.at(-1 - LAST)! / 2 ? [{ name, seconds: to.seconds, step }] : [];
    });
  const middle: IShown = shown(read, (from.seconds + to.seconds) / 2);
  const early: IMoving[] = [];
  const late: IMoving[] = [];
  for (const { name, steps } of moving) {
    const at: readonly number[] | undefined = middle.places.get(name);
    if (at === undefined) continue;
    const before: number = distance(from.places.get(name)!, at);
    const after: number = distance(at, to.places.get(name)!);
    if (before > after) early.push({ name, steps: [...steps, before] });
    else late.push({ name, steps: [...steps, after] });
  }
  return [
    ...narrow(read, from, middle, early, halvings - 1),
    ...narrow(read, middle, to, late, halvings - 1),
  ];
}

/** The farthest that any point of a thing goes, or how far it turns. */
function distance(a: readonly number[], b: readonly number[]): number {
  assert.equal(a.length, b.length, "a displayed thing keeps its points");
  // Both signs of a quaternion are the same rotation.
  if (a.length === 4) return Math.min(between(a, b, 0, 4, 1), between(a, b, 0, 4, -1));
  let farthest: number = 0;
  for (let i: number = 0; i < a.length; i += 3) farthest = Math.max(farthest, between(a, b, i, 3, 1));
  return farthest;
}

function between(a: readonly number[], b: readonly number[], from: number, width: number, sign: 1 | -1): number {
  let sum: number = 0;
  for (let i: number = from; i < from + width; ++i) sum += (a[i]! - sign * b[i]!) ** 2;
  return Math.sqrt(sum);
}

function shown(read: (seconds: number) => unknown, seconds: number): IShown {
  const places: Map<string, readonly number[]> = new Map();
  collect(read(seconds), "", places);
  return { seconds, places };
}

/** The places and rotations in a displayed value. Its speeds, normals and colors may change at once. */
function collect(value: unknown, path: string, places: Map<string, readonly number[]>): void {
  if (Array.isArray(value)) {
    if (typeof value[0] === "number") return;
    for (const [index, item] of value.entries()) collect(item, `${path}[${identity(item) ?? index}]`, places);
    return;
  }
  if (typeof value !== "object" || value === null || ArrayBuffer.isView(value)) return;
  for (const [key, item] of Object.entries(value)) {
    const name: string = `${path}.${key}`;
    if (key === "position") {
      const { x, y, z } = item as { x: number; y: number; z: number };
      places.set(name, [x, y, z]);
    } else if (key === "rotation") {
      const { x, y, z, w } = item as { x: number; y: number; z: number; w: number };
      places.set(name, [x, y, z, w]);
    } else if (key === "positions") places.set(name, item as readonly number[]);
    else collect(item, name, places);
  }
}

/** What tells a droplet from the others as they are born and die: its emitter and its number. */
function identity(item: unknown): string | null {
  const { spray, index, bone } = (item ?? {}) as { spray?: string; index?: number; bone?: string };
  if (spray !== undefined) return `${spray}:${index}`;
  return bone ?? null;
}
