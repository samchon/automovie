import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionTrajectory } from "./AutoMovieEngineMotionTrajectory";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import {
  prepareMotionFrameSurfaceNearest,
  prepareMotionFrameSurfaceOffset,
} from "./internal/motionFrameSurfacePatch";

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

  /** An entity reader that can use an input supplied with each timed read. */
  export interface IReader<Input> extends IAutoMovieMotionEntityReader {
    root(t: number, input?: Input): IAutoMovieRigidTransform;
    link(link: string): IAt<IAutoMovieRigidTransform, Input>;
    site(site: string): IAt<IAutoMovieRigidTransform, Input>;
    segment(
      ...args: Parameters<IAutoMovieMotionEntityReader["segment"]>
    ): IAt<IAutoMovieRigidTransform, Input>;
    rate(
      target: IAutoMovieMotionEntityReader.ITarget,
    ): IAt<IAutoMovieMotionFrameSample | null, Input>;
  }

  /** The frame readers that accept the caller's optional timed input. */
  export interface IScope<Input> extends IAutoMovieMotionEntityReader.IScope {
    reader(entity: string): IReader<Input>;
  }

  /**
   * Prepare a target's world frame.
   *
   * `world` is its own transform. `root`, `link` and `site` are read from the
   * named entity's reader. An `offset` composes its transform on the frame of
   * `of`: with `axes` `of` (the default) the offset is expressed in `of`'s
   * axes, as a child frame is; with `axes` `world` its translation runs along
   * world axes from `of`'s origin while its rotation still composes after
   * `of`'s. A `mirror` reflects `of` in the plane through `plane`'s origin
   * square to its +Y, `p − 2((p − c)·n)n`, and turns its rotation by a half
   * turn about that normal before and a half turn about its own X after,
   * `q_n·q·q_x`, which is the reflected axes with X negated again: a proper
   * rotation.
   * A `surfacePatch` translates its base in the plane perpendicular to the
   * base's +Y, keeping its rotation. A nearest placement projects the other
   * origin onto that plane and limits the displacement to the stated radius.
   *
   * It is made in two stages: the scope and the target's shape, which no read
   * changes (what each node is and which entity, link or site its leaves
   * name), and then the values of one read. The shape is a target whose
   * offsets, planes and `world` frames hold any values: only its nodes' types,
   * axes, plane kinds and leaves are taken. The values are a target of the
   * same shape, whose offsets' transforms, planes' frames and turns' degrees
   * are the read's; a target no read changes passes itself as both.
   *
   * @param scope The performance's entities and the acting one.
   * @param shape The target's shape.
   * @returns The reader of the values of a read, giving the reader of a film
   *   second: the frame, world metres. The timed read passes its optional
   *   input to the entity readers and throws for an unknown entity, link or
   *   site when it reaches that leaf.
   */
  export function prepareTransform<Input = unknown>(
    scope: IScope<Input>,
    shape: IAutoMovieMotionFrameTarget.IEntity,
  ): (
    values: IAutoMovieMotionFrameTarget.IEntity,
  ) => IAt<IAutoMovieRigidTransform, Input> {
    if (shape.type === "world")
      return (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ): IAt<IAutoMovieRigidTransform, Input> => {
        const fixed: IAutoMovieRigidTransform = (
          values as Extract<IAutoMovieMotionFrameTarget.IEntity, { type: "world" }>
        ).transform;
        return (): IAutoMovieRigidTransform => fixed;
      };
    if (shape.type === "offset") {
      const of: (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ) => IAt<IAutoMovieRigidTransform, Input> = prepareTransform(
        scope,
        shape.of,
      );
      return (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ): IAt<IAutoMovieRigidTransform, Input> => {
        const offset: Extract<
          IAutoMovieMotionFrameTarget.IEntity,
          { type: "offset" }
        > = values as Extract<
          IAutoMovieMotionFrameTarget.IEntity,
          { type: "offset" }
        >;
        const base: IAt<IAutoMovieRigidTransform, Input> = of(offset.of);
        const composed: (
          base: IAutoMovieRigidTransform,
        ) => IAutoMovieRigidTransform = prepareCompose(
          offset.transform,
          offset.axes ?? "of",
        );
        return (t: number, input?: Input): IAutoMovieRigidTransform =>
          composed(base(t, input));
      };
    }
    if (shape.type === "surfacePatch") {
      const of = prepareTransform(scope, shape.of);
      const toward =
        shape.placement.type === "nearest"
          ? prepareTransform(scope, shape.placement.toward)
          : undefined;
      return (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ): IAt<IAutoMovieRigidTransform, Input> => {
        const patch = values as IAutoMovieMotionFrameTargetSurfacePatch<
          IAutoMovieMotionFrameTarget.IEntity
        >;
        const base: IAt<IAutoMovieRigidTransform, Input> = of(patch.of);
        if (patch.placement.type === "offset") {
          const offset = prepareMotionFrameSurfaceOffset(patch.placement);
          return (t, input) => offset(base(t, input));
        }
        const origin: IAt<IAutoMovieRigidTransform, Input> = toward!(
          patch.placement.toward,
        );
        const nearest = prepareMotionFrameSurfaceNearest(patch.placement.radius);
        return (t, input) => nearest(base(t, input), origin(t, input).position);
      };
    }
    if (shape.type === "mirror") {
      const of: (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ) => IAt<IAutoMovieRigidTransform, Input> = prepareTransform(
        scope,
        shape.of,
      );
      const plane:
        | ((
            values: IAutoMovieMotionFrameTarget.IEntity,
          ) => IAt<IAutoMovieRigidTransform, Input>)
        | null =
        shape.plane.type === "world"
          ? null
          : prepareTransform(scope, shape.plane);
      return (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ): IAt<IAutoMovieRigidTransform, Input> => {
        const mirror: Extract<
          IAutoMovieMotionFrameTarget.IEntity,
          { type: "mirror" }
        > = values as Extract<
          IAutoMovieMotionFrameTarget.IEntity,
          { type: "mirror" }
        >;
        const base: IAt<IAutoMovieRigidTransform, Input> = of(mirror.of);
        if (mirror.plane.type === "world") {
          const reflected: (
            frame: IAutoMovieRigidTransform,
          ) => IAutoMovieRigidTransform = prepareReflect(
            mirror.plane.transform,
          );
          return (t: number, input?: Input): IAutoMovieRigidTransform =>
            reflected(base(t, input));
        }
        const glass: IAt<IAutoMovieRigidTransform, Input> = plane!(
          mirror.plane,
        );
        return (t: number, input?: Input): IAutoMovieRigidTransform => {
          const frame: IAutoMovieRigidTransform = base(t, input);
          return prepareReflect(glass(t, input))(frame);
        };
      };
    }
    if (shape.type === "turn") {
      const of: (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ) => IAt<IAutoMovieRigidTransform, Input> = prepareTransform(
        scope,
        shape.of,
      );
      const from: (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ) => IAt<IAutoMovieRigidTransform, Input> = prepareTransform(
        scope,
        shape.from,
      );
      const to: (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ) => IAt<IAutoMovieRigidTransform, Input> = prepareTransform(
        scope,
        shape.to,
      );
      return (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ): IAt<IAutoMovieRigidTransform, Input> => {
        const turn: Extract<
          IAutoMovieMotionFrameTarget.IEntity,
          { type: "turn" }
        > = values as Extract<
          IAutoMovieMotionFrameTarget.IEntity,
          { type: "turn" }
        >;
        const base: IAt<IAutoMovieRigidTransform, Input> = of(turn.of);
        const tail: IAt<IAutoMovieRigidTransform, Input> = from(turn.from);
        const head: IAt<IAutoMovieRigidTransform, Input> = to(turn.to);
        const turned: (
          frame: IAutoMovieRigidTransform,
          from: IAutoMovieVector3,
          to: IAutoMovieVector3,
        ) => IAutoMovieRigidTransform = prepareTurnAbout(turn.degrees);
        return (t: number, input?: Input): IAutoMovieRigidTransform =>
          turned(
            base(t, input),
            tail(t, input).position,
            head(t, input).position,
          );
      };
    }
    const target = { ...shape };
    const entity: string = target.entity ?? scope.actor;
    const bind = (): IAt<IAutoMovieRigidTransform, Input> => {
      const reader: IReader<Input> = scope.reader(entity);
      if (target.type === "root")
        return (t: number, input?: Input): IAutoMovieRigidTransform =>
          input === undefined ? reader.root(t) : reader.root(t, input);
      if (target.type === "link") return reader.link(target.link);
      if (target.type === "segment")
        return reader.segment(target.link, target.share, target.face);
      return reader.site(target.site);
    };
    let read: IAt<IAutoMovieRigidTransform, Input> | undefined;
    const frame = (t: number, input?: Input): IAutoMovieRigidTransform => {
      const bound: IAt<IAutoMovieRigidTransform, Input> = (read ??= bind());
      return input === undefined ? bound(t) : bound(t, input);
    };
    return (): IAt<IAutoMovieRigidTransform, Input> => frame;
  }

  /**
   * Prepare a target's world frame with its velocity, angular velocity and
   * acceleration.
   *
   * The derivatives are analytic where they can be carried exactly: a fixed
   * `world` frame is still; a `root`, `link` or `site` whose reader answers
   * `rate` takes that answer; a world-axes offset of such a frame moves with
   * it, since a constant world translation and a rotation composed after `of`'s
   * change neither velocity, angular velocity nor acceleration; a reflection
   * in a fixed `world` plane maps velocity and acceleration by the reflection
   * H and angular velocity by −H, an axial vector under an improper map.
   * Anywhere else, notably an offset in `of`'s axes or a moving mirror, whose
   * acceleration needs the angular acceleration a sample does not carry, they
   * are central differences of
   * `transform` at `STEP`: velocity `(p₊ − p₋)/2h`, acceleration `(p₊ − 2p₀ +
   * p₋)/h²`, angular velocity the axis and angle of `q₊·q₋⁻¹` over `2h`, both
   * quaternions taken on the same hemisphere.
   *
   * It is made in two stages as {@link prepareTransform}: the scope and the
   * target's shape, then fixed values or a provider of values of that shape.
   * A provider receives each stencil second and the timed input, because its
   * values can contribute to every rate. Center values are requested before
   * any neighboring reads so their refusal takes precedence.
   *
   * @param scope The performance's entities and the acting one.
   * @param shape The target's shape.
   * @returns The reader of the values of a read, giving the reader of a film
   *   second: the sample. It throws as the reader of {@link prepareTransform}
   *   does.
   * @throws {Error} As {@link prepareTransform} does.
   */
  export function prepareSample<Input = unknown>(
    scope: IScope<Input>,
    shape: IAutoMovieMotionFrameTarget.IEntity,
  ): (
    values:
      | IAutoMovieMotionFrameTarget.IEntity
      | IAt<IAutoMovieMotionFrameTarget.IEntity, Input>,
  ) => IAt<IAutoMovieMotionFrameSample, Input> {
    const analytic: ReturnType<typeof prepareAnalytic<Input>> =
      prepareAnalytic(scope, shape);
    const transform: ReturnType<typeof prepareTransform<Input>> =
      prepareTransform(scope, shape);
    const step: number = STEP;
    const difference: ReturnType<typeof prepareDifference> =
      prepareDifference(step);
    return (
      values:
        | IAutoMovieMotionFrameTarget.IEntity
        | IAt<IAutoMovieMotionFrameTarget.IEntity, Input>,
    ): IAt<IAutoMovieMotionFrameSample, Input> => {
      if (typeof values === "function") {
        const at = (t: number, input?: Input): IAutoMovieRigidTransform =>
          transform(values(t, input))(t, input);
        return (t: number, input?: Input): IAutoMovieMotionFrameSample => {
          const center: IAt<IAutoMovieRigidTransform, Input> = transform(
            values(t, input),
          );
          return difference(
            at(t - step, input),
            center(t, input),
            at(t + step, input),
          );
        };
      }
      const at: IAt<IAutoMovieRigidTransform, Input> = transform(values);
      const exact: IAt<IAutoMovieMotionFrameSample | null, Input> | undefined =
        analytic?.(values);
      return (t: number, input?: Input): IAutoMovieMotionFrameSample =>
        exact?.(t, input) ??
        difference(at(t - step, input), at(t, input), at(t + step, input));
    };
  }

  /** One frame a child may follow. */
  export interface IParent {
    /** The parent's world frame at a film second. */
    frame: (t: number) => IAutoMovieRigidTransform;

    /** Its weight at a film second, not negative; weights are normalised. */
    weight: (t: number) => number;

    /** The child's place in this parent's frame; read at `time` when absent. */
    offset?: IAutoMovieRigidTransform;
  }

  /** A child held by weighted parents. */
  export interface IAttachment {
    /** The child's world frame where every weight is 0. */
    child: (t: number) => IAutoMovieRigidTransform;

    /** The film second the offsets are read at where a parent gives none. */
    time: number;

    /** The parents, at least one. */
    parents: readonly IParent[];
  }

  /** A child's frame by time. */
  export interface IAttached {
    /** The child's world frame at a film second. */
    transform: (t: number) => IAutoMovieRigidTransform;

    /** The frame with its rates at a film second. */
    sample: (t: number) => IAutoMovieMotionFrameSample;

    /** Each parent's offset, in the parents' order. */
    offsets: readonly IAutoMovieRigidTransform[];
  }

  /** Why an attachment is refused. */
  export type AttachRefusal = "parents" | "opposed";

  /**
   * Holds a frame in parents whose weights change over time, each at a fixed
   * offset.
   *
   * Use it for a prop passed between hands, an object two people carry, or a
   * hand sliding on a rail. For one rigid parent use an `offset` target with
   * `prepareTransform`.
   *
   * Positions blend by weight, and rotations by the weighted mean quaternion.
   * Where the weights sum to 0 the child's own frame holds. A weight that steps
   * makes the frame jump: ramp it.
   *
   * Skill and seed change nothing here.
   *
   * Follows MoveIt 2 5399d29, `moveit_core/robot_state/src/attached_body.cpp`,
   * BSD-3, for the fixed offset, and Markley 2007, "Averaging quaternions", for
   * the blend.
   *
   * @param attachment The child, the second and the parents.
   * @returns The attached frame, or a refusal: `parents` (axis `parents`) for
   *   none: give one; `opposed` (axis `parents[i].offset`) for parents half a
   *   turn apart at `time`: give the offset.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function attach(
    attachment: IAttachment,
  ):
    | IAutoMovieEnginePrepared<IAttached>
    | IAutoMovieEngineRefusal<AttachRefusal> {
    return pendingKernel("AutoMovieEngineMotionFrame.attach", [attachment]);
  }
}

type IAt<Value, Input> = (t: number, input?: Input) => Value;

const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * The exact sample where every step of the target carries its derivatives
 * unchanged or from a reader; null as soon as one step cannot.
 */
function prepareAnalytic<Input>(
  scope: AutoMovieEngineMotionFrame.IScope<Input>,
  shape: IAutoMovieMotionFrameTarget.IEntity,
):
  | ((
      values: IAutoMovieMotionFrameTarget.IEntity,
    ) => IAt<IAutoMovieMotionFrameSample | null, Input>)
  | null {
  if (shape.type === "world")
    return (
      values: IAutoMovieMotionFrameTarget.IEntity,
    ): IAt<IAutoMovieMotionFrameSample | null, Input> => {
      const fixed: IAutoMovieRigidTransform = (
        values as Extract<IAutoMovieMotionFrameTarget.IEntity, { type: "world" }>
      ).transform;
      return (): IAutoMovieMotionFrameSample => ({
        transform: fixed,
        velocity: STILL,
        angularVelocity: STILL,
        acceleration: STILL,
      });
    };
  if (shape.type === "offset") {
    if ((shape.axes ?? "of") !== "world") return null;
    const of: ReturnType<typeof prepareAnalytic<Input>> = prepareAnalytic(
      scope,
      shape.of,
    );
    if (of === null) return null;
    return (
      values: IAutoMovieMotionFrameTarget.IEntity,
    ): IAt<IAutoMovieMotionFrameSample | null, Input> => {
      const offset: Extract<
        IAutoMovieMotionFrameTarget.IEntity,
        { type: "offset" }
      > = values as Extract<
        IAutoMovieMotionFrameTarget.IEntity,
        { type: "offset" }
      >;
      const base: IAt<IAutoMovieMotionFrameSample | null, Input> = of(
        offset.of,
      );
      const composed: (
        base: IAutoMovieRigidTransform,
      ) => IAutoMovieRigidTransform = prepareCompose(offset.transform, "world");
      return (t: number, input?: Input): IAutoMovieMotionFrameSample | null => {
        const here: IAutoMovieMotionFrameSample | null = base(t, input);
        return here === null
          ? null
          : { ...here, transform: composed(here.transform) };
      };
    };
  }
  // A turn about a moving line has no carried rates: its sample is read by
  // differences of the transform.
  if (shape.type === "turn" || shape.type === "surfacePatch") return null;
  if (shape.type === "mirror") {
    if (shape.plane.type !== "world") return null;
    const of: ReturnType<typeof prepareAnalytic<Input>> = prepareAnalytic(
      scope,
      shape.of,
    );
    if (of === null) return null;
    return (
      values: IAutoMovieMotionFrameTarget.IEntity,
    ): IAt<IAutoMovieMotionFrameSample | null, Input> => {
      const mirror: Extract<
        IAutoMovieMotionFrameTarget.IEntity,
        { type: "mirror" }
      > = values as Extract<
        IAutoMovieMotionFrameTarget.IEntity,
        { type: "mirror" }
      >;
      const plane: IAutoMovieRigidTransform = (
        mirror.plane as Extract<
          IAutoMovieMotionFrameTarget.IEntity,
          { type: "world" }
        >
      ).transform;
      const base: IAt<IAutoMovieMotionFrameSample | null, Input> = of(
        mirror.of,
      );
      const normal: IAutoMovieVector3 = facing(plane);
      const reflected: (
        frame: IAutoMovieRigidTransform,
      ) => IAutoMovieRigidTransform = prepareReflect(plane);
      function mirrored(v: IAutoMovieVector3): IAutoMovieVector3 {
        return AutoMovieEngineVector3.subtract(
          v,
          AutoMovieEngineVector3.scale(
            normal,
            2 * AutoMovieEngineVector3.dot(v, normal),
          ),
        );
      }
      return (t: number, input?: Input): IAutoMovieMotionFrameSample | null => {
        const here: IAutoMovieMotionFrameSample | null = base(t, input);
        if (here === null) return null;
        return {
          transform: reflected(here.transform),
          velocity: mirrored(here.velocity),
          angularVelocity: AutoMovieEngineVector3.scale(
            mirrored(here.angularVelocity),
            -1,
          ),
          acceleration: mirrored(here.acceleration),
        };
      };
    };
  }
  const entity: string = shape.entity ?? scope.actor;
  const rated: IAutoMovieMotionEntityReader.ITarget =
    shape.type === "root"
      ? { type: "root" }
      : shape.type === "link"
        ? { type: "link", link: shape.link }
        : shape.type === "segment"
          ? {
              type: "segment",
              link: shape.link,
              share: shape.share,
              ...(shape.face === undefined ? {} : { face: shape.face }),
            }
          : { type: "site", site: shape.site };
  let rate: IAt<IAutoMovieMotionFrameSample | null, Input> | undefined;
  const sample = (t: number, input?: Input): IAutoMovieMotionFrameSample | null => {
    const bound: IAt<IAutoMovieMotionFrameSample | null, Input> = (rate ??=
      scope.reader(entity).rate(rated));
    return input === undefined ? bound(t) : bound(t, input);
  };
  return (): IAt<IAutoMovieMotionFrameSample | null, Input> => sample;
}

/*
 * A frame turned right-handed by `degrees` about the line through `from`
 * toward `to`: its origin `a + R (p - a)` and its rotation `R q`, `R` the
 * axis-angle rotation. A line of no length has no axis and is refused.
 */
function prepareTurnAbout(
  degrees: number,
): (
  frame: IAutoMovieRigidTransform,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
) => IAutoMovieRigidTransform {
  return (
    frame: IAutoMovieRigidTransform,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ): IAutoMovieRigidTransform => {
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, from);
    const length: number = AutoMovieEngineVector3.length(line);
    if (!(length > 0))
      throw new RangeError(
        "a turn frame needs its from and to targets apart; fix: name two targets at different points",
      );
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
      AutoMovieEngineVector3.scale(line, 1 / length),
    )(degrees);
    return {
      position: AutoMovieEngineVector3.add(
        from,
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(frame.position, from),
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(turn, frame.rotation),
    };
  };
}

/*
 * Central differences of the pure transform. The quaternion difference is the
 * world-frame turn from the earlier to the later sample; flipping the later
 * quaternion onto the earlier's hemisphere keeps the turn under half a
 * revolution, which holds for any frame turning slower than pi / (2 STEP)
 * radians per second.
 */
function prepareDifference(
  step: number,
): (
  before: IAutoMovieRigidTransform,
  here: IAutoMovieRigidTransform,
  after: IAutoMovieRigidTransform,
) => IAutoMovieMotionFrameSample {
  const perSpan: number = 1 / (2 * step);
  const perSquare: number = 1 / (step * step);
  const turnRate: (
    from: IAutoMovieQuaternion,
    to: IAutoMovieQuaternion,
  ) => IAutoMovieVector3 = prepareTurnRate(2 * step);
  return (
    before: IAutoMovieRigidTransform,
    here: IAutoMovieRigidTransform,
    after: IAutoMovieRigidTransform,
  ): IAutoMovieMotionFrameSample => ({
    transform: here,
    velocity: AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(after.position, before.position),
      perSpan,
    ),
    angularVelocity: turnRate(before.rotation, after.rotation),
    acceleration: AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.subtract(after.position, here.position),
        AutoMovieEngineVector3.subtract(before.position, here.position),
      ),
      perSquare,
    ),
  });
}

/*
 * The angular velocity carrying `from` to `to` over `span` seconds: the axis
 * and angle of `to · from⁻¹`, scalar part made non-negative so the angle is
 * the shorter of the two ways round.
 */
function prepareTurnRate(
  span: number,
): (
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
) => IAutoMovieVector3 {
  return (
    from: IAutoMovieQuaternion,
    to: IAutoMovieQuaternion,
  ): IAutoMovieVector3 => {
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
  };
}

/*
 * A frame's +Y in the world, the normal of a mirror plane.
 */
function facing(frame: IAutoMovieRigidTransform): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: 1,
      z: 0,
    }),
  );
}

/*
 * A frame reflected in the plane through a mirror frame's origin square to its
 * +Y. The reflection H = I − 2nnᵀ is −(half turn about n) and negating X is
 * −(half turn about X), so H·R·diag(−1, 1, 1) is the proper rotation
 * q_n·q·q_x with q_n = (n, 0) and q_x = (1, 0, 0, 0).
 */
function prepareReflect(
  mirror: IAutoMovieRigidTransform,
): (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  const n: IAutoMovieVector3 = facing(mirror);
  const halfTurn: IAutoMovieQuaternion = { x: n.x, y: n.y, z: n.z, w: 0 };
  const flip: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };
  return (frame: IAutoMovieRigidTransform): IAutoMovieRigidTransform => {
    const depth: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(frame.position, mirror.position),
      n,
    );
    return {
      position: AutoMovieEngineVector3.subtract(
        frame.position,
        AutoMovieEngineVector3.scale(n, 2 * depth),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(halfTurn, frame.rotation),
          flip,
        ),
      ),
    };
  };
}

/*
 * An offset composed on its base. In `of` axes the translation turns with the
 * base; in `world` axes it does not. The rotation composes after the base's in
 * both, as A3's frame contract states (G23).
 */
function prepareCompose(
  offset: IAutoMovieRigidTransform,
  axes: "of" | "world",
): (base: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  if (axes === "of")
    return (base: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
      position: AutoMovieEngineVector3.add(
        base.position,
        AutoMovieEngineQuaternion.rotateVector(base.rotation, offset.position),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        base.rotation,
        offset.rotation,
      ),
    });
  return (base: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
    position: AutoMovieEngineVector3.add(base.position, offset.position),
    rotation: AutoMovieEngineQuaternion.multiply(
      base.rotation,
      offset.rotation,
    ),
  });
}
