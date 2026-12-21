import { AutoMovieGeometryGravity as Gravity, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionInterval as Interval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieWorldBounds as Bounds,
} from "@automovie/interface";

import type { prepareRootTracks } from "./prepareRootTracks";
import { boundHuman } from "./boundHuman";
import { rigsOf } from "./retainedRigs";
import { retainedPropsOf } from "./retainedProps";
import { retainedMotion } from "./retainedMotion";

const axes = ["x", "y", "z"] as const;

function include(a: Bounds, b: Bounds): void {
  for (const axis of axes) {
    a.min[axis] = Math.min(a.min[axis], b.min[axis]);
    a.max[axis] = Math.max(a.max[axis], b.max[axis]);
  }
}

/** Keep interpolation support at both ends and treat jumps as separate observations. */
export class MotionEnvelope {
  private readonly plans: ReadonlyMap<string, ReturnType<typeof prepareRootTracks>>;

  public constructor(
    plans: readonly ReturnType<typeof prepareRootTracks>[],
    public readonly selection?: IAutoMovieCompilerSelection<"performance">,
    private readonly reader?: Reader,
  ) {
    this.plans = new Map(plans.map((plan) => [plan.id, plan]));
  }

  public static of(reader: Reader): MotionEnvelope | null {
    return retainedMotion in reader && reader[retainedMotion] instanceof MotionEnvelope ?
      reader[retainedMotion] : null;
  }

  public footSpeed(id: string, bone: AutoMovieHumanoidBone, radius: number, start: number, end: number): number | null {
    if (!(start <= end && radius >= 0 && Number.isFinite(radius))) return null;
    return this.plans.get(id)?.footSpeed?.(bone, radius, start, end) ?? null;
  }

  public propSpeed(id: string, start: number, end: number): number | null {
    const reader = this.reader;
    if (!reader || !(reader.interval.start <= start && start <= end && end <= reader.interval.end)) return null;
    const props = retainedPropsOf(reader);
    const prop = props?.declarations.find((p) => p.id === id);
    if (!prop || !props || prop.tracks?.length || prop.soft || prop.softSpan || prop.tethers?.length) return null;
    if (props.drives?.has(id)) return prop.fixed && !reader.custody.some((row) => row.prop === id)
      ? props.drives.bound(id, { start, end }) : null;
    if (prop.fixed) return 0;
    if (!props.releases?.size) return null;
    for (const event of reader.interactions) {
      const path = props.releases.get(event.id);
      if (!path || path.launch.prop !== id || start < event.filmSecond || end > path.end) continue;
      if (path.launch.attitude?.kind === "spin") return null;
      if (path.dragSpeedBound !== undefined)
        return Number.isFinite(path.dragSpeedBound) ? path.dragSpeedBound : null;
      // Under uniform gravity the velocity vector is affine. Convexity of
      // its norm bounds the whole free segment by the larger endpoint.
      const speed = (t: number) => V.length(V.add(path.launch.velocity,
        V.scale(Gravity.down(), t - event.filmSecond)));
      const maximum = Math.max(speed(start), speed(end));
      return Number.isFinite(maximum) ? maximum : null;
    }
    return null;
  }

  public bound(id: string, interval: Interval): Reader.IBound | null {
    const plan = this.plans.get(id);
    if (!plan || plan.movements.length) return null;
    const fit = this.reader && retainedPropsOf(this.reader)?.fits?.get(id);
    if (fit || plan.animated)
      return boundHuman(plan, this.reader && rigsOf(this.reader)?.get(id), fit, interval);
    const { start, end } = interval;
    const keys: Set<number> = new Set([start, end]);
    for (const row of plan.rows) {
      if (start < row.start && row.start < end) keys.add(row.start);
      if (start < row.stop && row.stop < end) keys.add(row.stop);
    }
    const times: number[] = [...keys].sort((a, b) => a - b);
    const opening = plan.sample({ filmSecond: start });
    if (!opening.shapes.length) return null;
    const bounds = structuredClone(opening.shapes[0]!.bounds);
    const ids = opening.shapes.map((shape) => shape.id);
    const pieces: Reader.IPiece[] = [];
    const boundaries: Reader.IBoundary[] = [];
    let maximumSpeed: number | null = 0;
    for (const [i, filmSecond] of times.entries()) {
      const at = i === 0 ? opening : plan.sample({ filmSecond });
      boundaries.push({ filmSecond, at: ids, left: i === 0 ? null : ids,
        right: i + 1 === times.length ? null : ids });
      for (const shape of at.shapes) include(bounds, shape.bounds);
      if (i + 1 === times.length) break;
      const closing = times[i + 1]!;
      const before = plan.sample({ filmSecond: closing, side: "left" });
      let linear: number = 0;
      let spin: number = 0;
      for (const row of plan.rows) if (row.start < closing && row.stop > filmSecond) {
        linear += row.speed;
        spin += row.spin;
      }
      for (const [j, first] of at.shapes.entries()) {
        const last = before.shapes[j]!;
        const swept = structuredClone(first.bounds);
        include(swept, last.bounds);
        let speed: number = linear;
        if (spin > 0) {
          const a = at.subject.root.position;
          const b = before.subject.root.position;
          const radius = V.length({
            x: Math.max(Math.abs(first.bounds.min.x - a.x), Math.abs(first.bounds.max.x - a.x)),
            y: Math.max(Math.abs(first.bounds.min.y - a.y), Math.abs(first.bounds.max.y - a.y)),
            z: Math.max(Math.abs(first.bounds.min.z - a.z), Math.abs(first.bounds.max.z - a.z)),
          });
          speed += spin * radius;
          for (const axis of axes) {
            swept.min[axis] = Math.min(a[axis], b[axis]) - radius;
            swept.max[axis] = Math.max(a[axis], b[axis]) + radius;
          }
        }
        include(bounds, swept);
        pieces.push({ shape: first.id, body: id, bounds: swept,
          interval: { start: filmSecond, end: closing }, maximumSpeed: Number.isFinite(speed) ? speed : null });
        maximumSpeed = maximumSpeed !== null && Number.isFinite(speed) ? Math.max(maximumSpeed, speed) : null;
      }
    }
    return { bounds, maximumSpeed, pieces, boundaries, interval };
  }
}
