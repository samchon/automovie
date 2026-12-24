import {
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieTransform,
  IAutoMovieMotionInterval as Interval,
  IAutoMovieModelProducts as Model,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IDriveTrack } from "./IDriveTrack";
import { driveRatio } from "./driveRatio";
import { upper } from "./upper";

// hpp-core bc815168 src/continuous-validation/solid-solid-collision.cc:76-99,216-248
// and tests/test-continuous-validation.cc:134-180. Enclose each subtree about
// its pivot before passing its radius and possible slide to the parent.
export function prepareDriveBound(
  joints: Model["joints"],
  sites: Model["affordances"],
  solids: Model["solids"],
  tracks: ReadonlyMap<string, IDriveTrack>,
): (interval: Interval) => number | null {
  const frames: Map<string, IAutoMovieTransform> = new Map();
  const radii: Map<string, number> = new Map();
  for (const { id, rest, parent, parts } of joints) {
    const pivot: IAutoMovieTransform = parent === null
      ? rest
      : Transform.compose(frames.get(parent)!, rest);
    frames.set(id, pivot);
    let radius: number = 0;
    for (const part of parts) {
      if (!Object.hasOwn(solids, part) || !solids[part]!.length)
        return () => null;
      for (const shape of solids[part]!) {
        const core = Geometry.modelSolidCore(shape);
        for (const point of core.points)
          radius =
            Math.max(radius, upper(distance(point, pivot.translation) + core.radius));
      }
    }
    radii.set(id, radius);
  }
  const levers: Map<string, number> = new Map();
  for (let i: number = joints.length - 1; i >= 0; --i) {
    const { id, axes, parent, rest } = joints[i]!;
    const radius: number = radii.get(id)!;
    const axis: Model.IAxis | undefined = axes[0];
    const slide: boolean = axis?.unit === "m";
    levers.set(id, slide ? 1 : upper(radius * upper(Math3.radians(1))));
    if (parent === null) continue;
    const offset: Vector = rest.translation;
    const reach: number = upper(
      upper(Math.abs(offset.x) + Math.abs(offset.y)) + Math.abs(offset.z),
    );
    const extension: number = slide && axis?.range
      ? Math.max(Math.abs(axis.range[0]), Math.abs(axis.range[1]))
      : 0;
    radii.set(
      parent,
      Math.max(radii.get(parent)!, upper(upper(radius + reach) + extension)),
    );
  }

  // Transmission edges need not follow the spatial parent chain.
  const byId: Map<string, IAutoMovieAffordance> = new Map();
  const followers: Map<string, IAutoMovieAffordance[]> = new Map();
  for (const site of sites) {
    byId.set(site.id, site);
    if (!site.follows) continue;
    const list: IAutoMovieAffordance[] = followers.get(site.follows.id) ?? [];
    list.push(site);
    followers.set(site.follows.id, list);
  }
  const factors: Map<IDriveTrack, number> = new Map();
  for (const [id, track] of tracks) factors.set(track, coefficient(id, null));
  return (interval: Interval): number | null => {
    let speed: number = 0;
    for (const [track, factor] of factors) {
      const rate: number = track.speed(interval);
      if (rate && factor) speed = upper(speed + upper(factor * rate));
    }
    return speed <= Number.MAX_VALUE ? speed : null;
  };

  function coefficient(id: string, from: string | null): number {
    let value: number = levers.get(id)!;
    const edge = byId.get(id)?.follows;
    if (edge && edge.id !== from)
      value =
        upper(value + upper(driveRatio(edge, true) * coefficient(edge.id, id)));
    for (const child of followers.get(id) ?? [])
      if (child.id !== from)
        value =
          upper(value + upper(driveRatio(child.follows!, false) * coefficient(child.id, id)));
    return value;
  }

  // The L1 distance encloses every Euclidean lever, including off-axis centres.
  function distance(a: Vector, b: Vector): number {
    return upper(
      upper(upper(Math.abs(a.x - b.x)) + upper(Math.abs(a.y - b.y))) + upper(Math.abs(a.z - b.z)),
    );
  }
}
