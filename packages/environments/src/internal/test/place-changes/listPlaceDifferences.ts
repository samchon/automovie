import { qclose } from "@automovie/config";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVisualApproximationPolicy,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import type { IPlaceReading } from "./IPlaceReading";
import { describeFinding } from "./describeFinding";
import { placePath } from "./placePath";
import { readRestExtent } from "./readRestExtent";

/**
 * List what two compilations give differently: names, order, frames, sizes, anchors and
 * findings.
 *
 * Frames and sizes agree within rounding, or within the policy where one is given. A
 * position is then taken relative to the thing that stands there and a size relative to
 * itself, never to the room. Everything else is compared exactly.
 *
 * @param options.reordered Whether the change may alter the order of the members.
 * @param options.policy How far a frame and a size may be approximated.
 */
export function listPlaceDifferences(
  before: IPlaceReading,
  after: IPlaceReading,
  {
    reordered = false,
    policy,
  }: {
    readonly reordered?: boolean;
    readonly policy?: IAutoMovieVisualApproximationPolicy;
  } = {},
): string[] {
  const old: ReadonlyMap<string, IStand> = standsOf(before);
  const now: ReadonlyMap<string, IStand> = standsOf(after);
  const lines: string[] = [];
  const kept = (own: ReadonlyMap<string, IStand>, other: ReadonlyMap<string, IStand>): string[] =>
    [...own.keys()].filter((name) => other.has(name));
  const [first, second] = [kept(old, now), kept(now, old)];
  if (!reordered && first.some((key, index) => key !== second[index])) {
    const names = (keys: string[]): string => keys.map((key) => old.get(key)!.name).join(", ");
    lines.push(`order: ${names(first)} became ${names(second)}`);
  }

  for (const [key, a] of old) {
    const { name } = a;
    const b: IStand | undefined = now.get(key);
    if (b === undefined) {
      lines.push(`${name}: is gone`);
      continue;
    }
    const reach: number = policy ? policy.maxRelativePosition * a.extent : 0;
    const [p, q] = [a.frame.position, b.frame.position];
    const [x, y, z] = [q.x - p.x, q.y - p.y, q.z - p.z];
    const moved: number = Math.sqrt(x * x + y * y + z * z);
    if (moved > reach + ROUNDING) lines.push(`${name}: moved by ${round(moved)} m`);
    const [r, s] = [a.frame.rotation, b.frame.rotation];
    if (!turnsWithin(r, s, (policy?.maxRotationDegrees ?? 0) + ROUNDING))
      lines.push(`${name}: turned by ${round(turnBetween(r, s))} degrees`);
    for (const axis of ["x", "y", "z"] as const) {
      const [from, to] = [a.size?.[axis], b.size?.[axis]];
      if (from === undefined && to === undefined) continue;
      const slack: number = (policy?.maxRelativeSize ?? 0) * (from ?? 0) + ROUNDING;
      if (from === undefined || to === undefined || Math.abs(to - from) > slack)
        lines.push(`${name}: size ${axis} ${round(from)} became ${round(to)}`);
    }
  }
  for (const [key, { name }] of now) if (!old.has(key)) lines.push(`${name}: is new`);

  for (const severity of ["errors", "warnings"] as const) {
    const [told, tells] = [before, after].map((place) =>
      JSON.stringify(place[severity].map(describeFinding)),
    );
    if (told !== tells) lines.push(`${severity}: ${told} became ${tells}`);
  }
  return lines;
}

/** A placed thing or an anchor. */
interface IStand {
  readonly name: string;
  readonly frame: IAutoMovieRigidTransform;

  /** The own size of a placed thing; none for an anchor. */
  readonly size?: Readonly<Record<"x" | "y" | "z", number>>;

  /** The greatest size of the thing that stands there, metres; 0 where nothing does. */
  readonly extent: number;
}

/** Rounding of a world frame, metres or degrees. */
const ROUNDING: number = 1e-9;

function standsOf(place: IPlaceReading): ReadonlyMap<string, IStand> {
  const { compiler, environment } = place;
  const stands: Map<string, IStand> = new Map();
  if (environment === null) return stands;
  for (const placement of environment.placements) {
    const box: IAutoMovieWorldBounds | null = readRestExtent(place, placement);
    const size = box && {
      x: box.max.x - box.min.x,
      y: box.max.y - box.min.y,
      z: box.max.z - box.min.z,
    };
    stands.set(JSON.stringify(placement.path), {
      name: placePath(placement.path),
      frame: placement.frame,
      extent: size ? Math.max(size.x, size.y, size.z) : 0,
      ...(size && { size }),
    });
  }
  for (const { path, frame } of compiler.environment.anchors(environment).value ?? []) {
    // An anchor lies on the nearest thing whose path it continues.
    let extent: number = 0;
    for (let i: number = path.length; i > 0 && !extent; --i)
      extent = stands.get(JSON.stringify(path.slice(0, i)))?.extent ?? 0;
    stands.set(`anchor ${JSON.stringify(path)}`, { name: `anchor ${placePath(path)}`, frame, extent });
  }
  return stands;
}

/** Whether the shortest turn from one to the other is at most so many degrees. */
function turnsWithin(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion, degrees: number): boolean {
  return qclose(a, b, (degrees * Math.PI) / 180);
}

/** The shortest turn from one to the other, degrees: the least that {@link turnsWithin} admits. */
function turnBetween(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  let [low, high]: [number, number] = [0, 180];
  while (high - low > 1e-12) {
    const middle: number = (low + high) / 2;
    if (turnsWithin(a, b, middle)) high = middle;
    else low = middle;
  }
  return high;
}

function round(value: number | undefined): number | "nothing" {
  return value === undefined ? "nothing" : Number(value.toFixed(6));
}
