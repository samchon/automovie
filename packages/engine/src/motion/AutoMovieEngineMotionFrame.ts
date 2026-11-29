import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionTrajectory } from "./AutoMovieEngineMotionTrajectory";

/**
 * Frames named by what carries them, read at film seconds with their motion:
 * the one evaluator of `IAutoMovieMotionFrameTarget.IEntity` for every entity,
 * person, animal, vehicle or prop.
 *
 * A target is a reference, so the frame moves with what it names. A target
 * without `entity` names the scope's actor. Every read is a pure function of
 * its arguments and the readers': nothing is kept between reads, so a second
 * reads the same in any order and at any rate.
 */
export namespace AutoMovieEngineMotionFrame {
  /**
   * The step of the central differences, seconds: the engine's plan step
   * (`AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep`).
   */
  export const STEP: number =
    AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();

  /**
   * A target's world frame at a film second.
   *
   * `world` is its own transform. `root`, `link` and `site` are read from the
   * named entity's reader. An `offset` composes its transform on the frame of
   * `of`: with `axes` `of` (the default) the offset is expressed in `of`'s
   * axes, as a child frame is; with `axes` `world` its translation runs along
   * world axes from `of`'s origin while its rotation still composes after
   * `of`'s.
   *
   * @param scope The performance's entities and the acting one.
   * @param target The frame target.
   * @param seconds Film seconds.
   * @returns The frame, world metres.
   * @throws {Error} When the scope has no such entity, or the entity no such
   *   link or site, as its reader throws.
   */
  export function transform(
    scope: IAutoMovieMotionEntityReader.IScope,
    target: IAutoMovieMotionFrameTarget.IEntity,
    seconds: number,
  ): IAutoMovieRigidTransform {
    if (target.type === "world") return target.transform;
    if (target.type === "offset")
      return compose(
        transform(scope, target.of, seconds),
        target.transform,
        target.axes ?? "of",
      );
    const reader: IAutoMovieMotionEntityReader = scope.reader(
      target.entity ?? scope.actor,
    );
    if (target.type === "root") return reader.root(seconds);
    if (target.type === "link") return reader.link(target.link, seconds);
    if (target.type === "segment")
      return reader.segment(target.link, target.share, target.face, seconds);
    return reader.site(target.site, seconds);
  }

  /**
   * A target's world frame at a film second with its velocity, angular velocity
   * and acceleration.
   *
   * The derivatives are analytic where they can be carried exactly: a fixed
   * `world` frame is still; a `root`, `link` or `site` whose reader answers
   * `rate` takes that answer; a world-axes offset of such a frame moves with
   * it, since a constant world translation and a rotation composed after `of`'s
   * change neither velocity, angular velocity nor acceleration. Anywhere else,
   * notably an offset in `of`'s axes, whose acceleration needs the angular
   * acceleration a sample does not carry, they are central differences of
   * `transform` at `STEP`: velocity `(p₊ − p₋)/2h`, acceleration `(p₊ − 2p₀ +
   * p₋)/h²`, angular velocity the axis and angle of `q₊·q₋⁻¹` over `2h`, both
   * quaternions taken on the same hemisphere.
   *
   * @param scope The performance's entities and the acting one.
   * @param target The frame target.
   * @param seconds Film seconds.
   * @returns The sample.
   * @throws {Error} As {@link transform} does.
   */
  export function sample(
    scope: IAutoMovieMotionEntityReader.IScope,
    target: IAutoMovieMotionFrameTarget.IEntity,
    seconds: number,
  ): IAutoMovieMotionFrameSample {
    return (
      analytic(scope, target, seconds) ?? difference(scope, target, seconds)
    );
  }
}

const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * The exact sample where every step of the target carries its derivatives
 * unchanged or from a reader; null as soon as one step cannot.
 */
function analytic(
  scope: IAutoMovieMotionEntityReader.IScope,
  target: IAutoMovieMotionFrameTarget.IEntity,
  seconds: number,
): IAutoMovieMotionFrameSample | null {
  if (target.type === "world")
    return {
      transform: target.transform,
      velocity: STILL,
      angularVelocity: STILL,
      acceleration: STILL,
    };
  if (target.type === "offset") {
    if ((target.axes ?? "of") !== "world") return null;
    const base: IAutoMovieMotionFrameSample | null = analytic(
      scope,
      target.of,
      seconds,
    );
    if (base === null) return null;
    return {
      ...base,
      transform: compose(base.transform, target.transform, "world"),
    };
  }
  const reader: IAutoMovieMotionEntityReader = scope.reader(
    target.entity ?? scope.actor,
  );
  if (target.type === "root") return reader.rate({ type: "root" }, seconds);
  if (target.type === "link")
    return reader.rate({ type: "link", link: target.link }, seconds);
  if (target.type === "segment")
    return reader.rate(
      {
        type: "segment",
        link: target.link,
        share: target.share,
        ...(target.face === undefined ? {} : { face: target.face }),
      },
      seconds,
    );
  return reader.rate({ type: "site", site: target.site }, seconds);
}

/*
 * Central differences of the pure transform. The quaternion difference is the
 * world-frame turn from the earlier to the later sample; flipping the later
 * quaternion onto the earlier's hemisphere keeps the turn under half a
 * revolution, which holds for any frame turning slower than pi / (2 STEP)
 * radians per second.
 */
function difference(
  scope: IAutoMovieMotionEntityReader.IScope,
  target: IAutoMovieMotionFrameTarget.IEntity,
  seconds: number,
): IAutoMovieMotionFrameSample {
  const h: number = AutoMovieEngineMotionFrame.STEP;
  const before: IAutoMovieRigidTransform = AutoMovieEngineMotionFrame.transform(
    scope,
    target,
    seconds - h,
  );
  const now: IAutoMovieRigidTransform = AutoMovieEngineMotionFrame.transform(
    scope,
    target,
    seconds,
  );
  const after: IAutoMovieRigidTransform = AutoMovieEngineMotionFrame.transform(
    scope,
    target,
    seconds + h,
  );
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(after.position, before.position),
    1 / (2 * h),
  );
  const acceleration: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.subtract(after.position, now.position),
      AutoMovieEngineVector3.subtract(before.position, now.position),
    ),
    1 / (h * h),
  );
  return {
    transform: now,
    velocity,
    angularVelocity: turnRate(before.rotation, after.rotation, 2 * h),
    acceleration,
  };
}

/*
 * The angular velocity carrying `from` to `to` over `span` seconds: the axis
 * and angle of `to · from⁻¹`, scalar part made non-negative so the angle is
 * the shorter of the two ways round.
 */
function turnRate(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
  span: number,
): IAutoMovieVector3 {
  const delta: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    to,
    AutoMovieEngineQuaternion.inverse(from),
  );
  const sign: number = delta.w < 0 ? -1 : 1;
  const vector: IAutoMovieVector3 = {
    x: delta.x * sign,
    y: delta.y * sign,
    z: delta.z * sign,
  };
  const sine: number = AutoMovieEngineVector3.length(vector);
  if (sine === 0) return STILL;
  const angle: number = 2 * Math.atan2(sine, delta.w * sign);
  return AutoMovieEngineVector3.scale(vector, angle / (sine * span));
}

/*
 * An offset composed on its base. In `of` axes the translation turns with the
 * base; in `world` axes it does not. The rotation composes after the base's in
 * both, as A3's frame contract states (G23).
 */
function compose(
  base: IAutoMovieRigidTransform,
  offset: IAutoMovieRigidTransform,
  axes: "of" | "world",
): IAutoMovieRigidTransform {
  return {
    position: AutoMovieEngineVector3.add(
      base.position,
      axes === "of"
        ? AutoMovieEngineQuaternion.rotateVector(base.rotation, offset.position)
        : offset.position,
    ),
    rotation: AutoMovieEngineQuaternion.multiply(
      base.rotation,
      offset.rotation,
    ),
  };
}
