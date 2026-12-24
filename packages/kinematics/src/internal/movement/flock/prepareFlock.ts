import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRandom as Random,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionSpacingSteered as Flock,
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IFlockInfluence } from "./IFlockInfluence";
import type { IFlockObstacle } from "./IFlockObstacle";
import { accumulateFlockInfluences } from "./accumulateFlockInfluences";
import { perpendicular } from "./perpendicular";

/** Couzin steering from automovie c86e551a, crowd-motion/prepareFlock. */
export function prepareFlock(
  props: Context.IData<Flock>,
  start: number,
  end: number,
  guide: ((t: number) => Vector) | undefined,
  obstacles: readonly IFlockObstacle[],
): Moved.IBody[] | null {
  const { speed, turn, repulsion, orientation = repulsion, attraction, step = 0.1 } = props;
  const count: number = Math.ceil((end - start) / step);
  if (!(count >= 1 && count < 0xffffffff && start + step > start &&
    end - step < end && Number.isFinite(speed * step))) return null;
  const visibility = Math.cos(M.radians(props.vision / 2)) - 1e-14;
  const turnRate = M.radians(turn);
  const sigma = M.radians(props.noise);
  const lead = props.lead ?? 0.5;
  const floor = props.floor ?? -Infinity;
  const ceiling = props.ceiling ?? Infinity;
  const random = Random.createRandom(Random.deriveSeed(props.seed, "flock"));
  let points = props.agents.map((agent) => V.copy(agent.at));
  let headings = props.agents.map((agent) => V.normalize(agent.velocity));
  const zero: Vector = V.create();
  const influences: IFlockInfluence[] = points.map(() => ({
    away: undefined,
    aligned: undefined,
    toward: undefined,
  }));
  const tracks = points.map(() => new Array<ReturnType<typeof segment>>());
  const forward = V.create(0, 0, 1);
  const facing = M.prepareRotationBetween(forward);
  const rotations = headings.map(facing);
  function segment(
    point: Vector,
    next: Vector,
    first: IAutoMovieQuaternion,
    last: IAutoMovieQuaternion,
    dt: number,
  ): (u: number, held: boolean) => IAutoMovieMotionFrameSample {
    const velocity = V.scale(V.subtract(next, point), 1 / dt);
    const rotate = Q.prepareSlerp(first, last);
    const delta = Q.multiply(last, Q.inverse(first));
    const axis = V.create(delta.x, delta.y, delta.z);
    const angle = 2 * Math.atan2(V.length(axis), Math.abs(delta.w));
    const angular = V.scale(
      V.normalize(axis),
      (delta.w < 0 ? -angle : angle) / dt,
    );
    return (u: number, held: boolean) => ({
      transform: {
        position: V.addScaled(point, velocity, dt * u),
        rotation: rotate(u),
      },
      velocity: held ? V.create() : V.copy(velocity),
      angularVelocity: held ? V.create() : V.copy(angular),
      acceleration: V.create(),
    });
  }
  // Couzin et al. (2002), doi:10.1006/jtbi.2002.3065, equations 1-5.
  for (let k: number = 0; k < count; ++k) {
    const elapsed = k * step;
    const t = start + elapsed;
    const dt = Math.min(step, end - start - elapsed);
    if (
      !(dt > 0 &&
      Number.isFinite(Math.PI / dt) &&
      (k === 0 ||
      t > start + (k -
      1) * step) &&
      t < end)
    )
      return null;
    const turnLimit = turnRate * dt;
    const travel = speed * dt;
    let turnCosine: number | undefined;
    let turnSine: number | undefined;
    const goal: Vector | undefined = guide?.(t);
    const spheres = obstacles.map((o) => ({ at: o.centre(t), reach: o.reach }));
    accumulateFlockInfluences(
      points,
      headings,
      repulsion,
      orientation,
      attraction,
      visibility,
      influences,
      zero,
    );
    const nextHeadings = headings.map((heading, i) => {
      const at = points[i]!;
      const { aligned, toward, away: neighborRepulsion }: IFlockInfluence =
        influences[i]!;
      let away: Vector = neighborRepulsion ?? zero;
      let repelling: boolean = neighborRepulsion !== undefined;
      for (const obstacle of spheres) {
        const offset = V.subtract(at, obstacle.at);
        if (V.length(offset) < obstacle.reach) {
          away = V.add(away, V.normalize(offset));
          repelling = true;
        }
      }
      let desired = repelling
        ? away
        : V.add(
            aligned === undefined ? zero : V.add(aligned, heading),
            toward ?? zero,
          );
      if (V.length(desired) === 0) desired = heading;
      if (!repelling && goal && V.distance(goal, at) > 0)
        desired = V.addScaled(
          V.scale(V.normalize(desired), 1 - lead),
          V.normalize(V.subtract(goal, at)),
          lead,
        );
      let direction = V.length(desired) === 0 ? heading : V.normalize(desired);
      if (sigma > 0) {
        const draw = (k * headings.length + i) * 3;
        const angle =
          sigma *
          Math.sqrt(-2 * Math.log(1 - random.float(draw))) *
          Math.cos(2 * Math.PI * random.float(draw + 1));
        const bearing = 2 * Math.PI * random.float(draw + 2);
        const side = perpendicular(direction);
        const tangent = V.addScaled(
          V.scale(side, Math.cos(bearing)),
          V.cross(direction, side),
          Math.sin(bearing),
        );
        direction = V.addScaled(
          V.scale(direction, Math.cos(angle)),
          tangent,
          Math.sin(angle),
        );
      }
      const cosine = M.clamp(V.dot(heading, direction), -1, 1);
      if (Math.acos(cosine) <= turnLimit) return direction;
      const tangent = V.addScaled(direction, heading, -cosine);
      turnCosine ??= Math.cos(turnLimit);
      turnSine ??= Math.sin(turnLimit);
      return V.addScaled(
        V.scale(heading, turnCosine),
        V.length(tangent) < 1e-12
          ? perpendicular(heading)
          : V.normalize(tangent),
        turnSine,
      );
    });
    points = points.map((point, i) => {
      const next = V.addScaled(point, nextHeadings[i]!, travel);
      next.y = M.clamp(next.y, floor, ceiling);
      const rotation = facing(nextHeadings[i]!);
      tracks[i]!.push(segment(point, next, rotations[i]!, rotation, dt));
      rotations[i] = rotation;
      return next;
    });
    if (points.some((p) => !Number.isFinite(Math.hypot(p.x, p.y, p.z))))
      return null;
    headings = nextHeadings;
  }
  function locate(t: number) {
    const elapsed = M.clamp(t - start, 0, end - start);
    const i = Math.min(count - 1, Math.floor(elapsed / step));
    const u = (elapsed - i * step) / Math.min(step, end - start - i * step);
    return { i, u };
  }
  return tracks.map((track): Moved.IBody => {
    function rate(t: number): IAutoMovieMotionFrameSample {
      const { i, u } = locate(t);
      return track[i]!(u, t < start || t > end);
    }
    return {
      start, end, instants: [], cycles: [], rate,
      root: (t) => rate(t).transform,
      pose: (t) => ({ root: rate(t).transform, links: {}, travels: {} }),
      frame: () => null,
    };
  });
}
