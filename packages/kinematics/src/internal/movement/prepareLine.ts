import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovementHitch,
  IAutoMovieMotionMovementLine,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { prepareHitch } from "./prepareHitch";
import { timeHitchPasses } from "./timeHitchPasses";

/** Connect consecutive guides exactly, then hang unused rope down world Y. */
export function prepareLine(
  movement: Context.IData<IAutoMovieMotionMovementLine | IAutoMovieMotionMovementHitch>,
  performance?: IAutoMoviePerformanceReader,
): IAutoMovieMotionMoved.ILine | null {
  const { id, radius, length, color = "#808080" } = movement;
  if (!id || !(radius > 0 &&
    Number.isFinite(radius)) || !/^#[0-9a-f]{6}$/i.test(color) ||
      (length !== undefined &&
        !(length > 0 &&
        Number.isFinite(length)))) return null;
  const targets = movement.type === "line"
    ? movement.through
    : [movement.from, movement.to];
  const passes = movement.type === "hitch"
    ? timeHitchPasses(movement.passes)
    : null;
  const hitch = movement.type === "hitch"
    ? prepareHitch(
        movement,
        passes!,
        movement.from.type === "world" && movement.to.type === "world"
          ? [movement.from.transform.position, movement.to.transform]
          : undefined,
      )
    : null;
  if (targets.length < 2 || (movement.type === "hitch" && !hitch)) return null;
  function frame(
    target: Context.IData<IAutoMovieMotionFrameTarget>,
    filmSecond: number,
  ): Frame | null {
    if (target.type === "world") return target.transform;
    if (target.type === "offset" && target.axes !== "world") {
      const base = frame(target.of, filmSecond);
      return base && Rigid.prepareCompose(base)(target.transform);
    }
    if (!performance || (target.type !== "root" &&
      target.type !== "site") || !target.entity ||
        (target.type === "site" && target.along)) return null;
    const site = target.type === "site" ? target.site : undefined;
    const prop = performance.prop(target.entity, { filmSecond }, site);
    if (prop.success) return prop.value;
    const sample = performance.read({ filmSecond });
    if (!sample.success) return null;
    const actor = sample.value.performers.find(
      (row) => row.id === target.entity,
    );
    if (!actor) return null;
    if (!site) return actor.root;
    const placed = actor.frames.find(
      (row) => row.type === "site" && row.path.length === 1 && row.path[0] === site,
    );
    return placed
      ? { position: placed.world.translation, rotation: placed.world.rotation }
      : null;
  }
  function at(time: number): Vector[] | null {
    const filmSecond = performance
      ? Math.min(
          performance.interval.end,
          Math.max(performance.interval.start, time),
        )
      : time;
    const guides: Frame[] = [];
    for (const target of targets) {
      const guide = frame(target, filmSecond);
      if (!guide || !Number.isFinite(guide.position.x) || !Number.isFinite(guide.position.y) ||
          !Number.isFinite(guide.position.z)) return null;
      guides.push(guide);
    }
    const path = hitch
      ? hitch(guides[0]!.position, guides[1]!, fixed ? time : filmSecond)
      : guides.map((guide) => guide.position);
    if (!path) return null;
    let used: number = 0;
    for (let i: number = 1; i < path.length; ++i)
      used += V.distance(path[i - 1]!, path[i]!);
    if (!Number.isFinite(used) || (length !== undefined &&
      used > length))
      return null;
    if (length !== undefined && length > used) {
      const last = path.at(-1)!;
      const y: number = last.y - (length - used);
      if (!Number.isFinite(y)) return null;
      path.push({ ...last, y });
    }
    return path.map((point) => ({ ...point }));
  }
  const fixed: boolean = targets.every((target) => target.type === "world");
  const initial = at(performance?.interval.start ?? 0);
  if (!initial || (hitch && !at(passes!.at(-1)!.end))) return null;
  const constant = fixed && !hitch ? initial : null;
  return {
    id,
    radius,
    color,
    points(time) {
      if (!Number.isFinite(time)) return null;
      return constant ? constant.map((point) => ({ ...point })) : at(time);
    },
  };
}
