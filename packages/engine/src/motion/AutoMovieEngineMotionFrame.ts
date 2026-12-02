import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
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
   *   second: the frame, world metres. It throws where the entity has no such
   *   link or site, as its reader throws.
   * @throws {Error} When the scope has no such entity.
   */
  export function prepareTransform(
    scope: IAutoMovieMotionEntityReader.IScope,
    shape: IAutoMovieMotionFrameTarget.IEntity,
  ): (
    values: IAutoMovieMotionFrameTarget.IEntity,
  ) => (t: number) => IAutoMovieRigidTransform {
    if (shape.type === "world")
      return (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ): ((t: number) => IAutoMovieRigidTransform) => {
        const fixed: IAutoMovieRigidTransform = (
          values as Extract<IAutoMovieMotionFrameTarget.IEntity, { type: "world" }>
        ).transform;
        return (): IAutoMovieRigidTransform => fixed;
      };
    if (shape.type === "offset") {
      const of: (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ) => (t: number) => IAutoMovieRigidTransform = prepareTransformOf(
        scope,
        shape.of,
      );
      return (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ): ((t: number) => IAutoMovieRigidTransform) => {
        const offset: Extract<
          IAutoMovieMotionFrameTarget.IEntity,
          { type: "offset" }
        > = values as Extract<
          IAutoMovieMotionFrameTarget.IEntity,
          { type: "offset" }
        >;
        const base: (t: number) => IAutoMovieRigidTransform = of(offset.of);
        const composed: (
          base: IAutoMovieRigidTransform,
        ) => IAutoMovieRigidTransform = prepareCompose(
          offset.transform,
          offset.axes ?? "of",
        );
        return (t: number): IAutoMovieRigidTransform => composed(base(t));
      };
    }
    if (shape.type === "mirror") {
      const of: (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ) => (t: number) => IAutoMovieRigidTransform = prepareTransformOf(
        scope,
        shape.of,
      );
      const plane:
        | ((
            values: IAutoMovieMotionFrameTarget.IEntity,
          ) => (t: number) => IAutoMovieRigidTransform)
        | null =
        shape.plane.type === "world"
          ? null
          : prepareTransformOf(scope, shape.plane);
      return (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ): ((t: number) => IAutoMovieRigidTransform) => {
        const mirror: Extract<
          IAutoMovieMotionFrameTarget.IEntity,
          { type: "mirror" }
        > = values as Extract<
          IAutoMovieMotionFrameTarget.IEntity,
          { type: "mirror" }
        >;
        const base: (t: number) => IAutoMovieRigidTransform = of(mirror.of);
        if (mirror.plane.type === "world") {
          const reflected: (
            frame: IAutoMovieRigidTransform,
          ) => IAutoMovieRigidTransform = prepareReflect(
            mirror.plane.transform,
          );
          return (t: number): IAutoMovieRigidTransform => reflected(base(t));
        }
        const glass: (t: number) => IAutoMovieRigidTransform = plane!(
          mirror.plane,
        );
        return (t: number): IAutoMovieRigidTransform => {
          const frame: IAutoMovieRigidTransform = base(t);
          return prepareReflect(glass(t))(frame);
        };
      };
    }
    if (shape.type === "turn") {
      const of: (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ) => (t: number) => IAutoMovieRigidTransform = prepareTransformOf(
        scope,
        shape.of,
      );
      const from: (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ) => (t: number) => IAutoMovieRigidTransform = prepareTransformOf(
        scope,
        shape.from,
      );
      const to: (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ) => (t: number) => IAutoMovieRigidTransform = prepareTransformOf(
        scope,
        shape.to,
      );
      return (
        values: IAutoMovieMotionFrameTarget.IEntity,
      ): ((t: number) => IAutoMovieRigidTransform) => {
        const turn: Extract<
          IAutoMovieMotionFrameTarget.IEntity,
          { type: "turn" }
        > = values as Extract<
          IAutoMovieMotionFrameTarget.IEntity,
          { type: "turn" }
        >;
        const base: (t: number) => IAutoMovieRigidTransform = of(turn.of);
        const tail: (t: number) => IAutoMovieRigidTransform = from(turn.from);
        const head: (t: number) => IAutoMovieRigidTransform = to(turn.to);
        const turned: (
          frame: IAutoMovieRigidTransform,
          from: IAutoMovieVector3,
          to: IAutoMovieVector3,
        ) => IAutoMovieRigidTransform = prepareTurnAbout(turn.degrees);
        return (t: number): IAutoMovieRigidTransform =>
          turned(base(t), tail(t).position, head(t).position);
      };
    }
    const reader: IAutoMovieMotionEntityReader = scope.reader(
      shape.entity ?? scope.actor,
    );
    const read: (t: number) => IAutoMovieRigidTransform =
      shape.type === "root"
        ? (t: number): IAutoMovieRigidTransform => reader.root(t)
        : shape.type === "link"
          ? reader.link(shape.link)
          : shape.type === "segment"
            ? reader.segment(shape.link, shape.share, shape.face)
            : reader.site(shape.site);
    return (): ((t: number) => IAutoMovieRigidTransform) => read;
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
   * target's shape, then the values of one read; a target no read changes
   * passes itself as both.
   *
   * @param scope The performance's entities and the acting one.
   * @param shape The target's shape.
   * @returns The reader of the values of a read, giving the reader of a film
   *   second: the sample. It throws as the reader of {@link prepareTransform}
   *   does.
   * @throws {Error} As {@link prepareTransform} does.
   */
  export function prepareSample(
    scope: IAutoMovieMotionEntityReader.IScope,
    shape: IAutoMovieMotionFrameTarget.IEntity,
  ): (
    values: IAutoMovieMotionFrameTarget.IEntity,
  ) => (t: number) => IAutoMovieMotionFrameSample {
    const analytic: ReturnType<typeof prepareAnalyticOf> = prepareAnalyticOf(
      scope,
      shape,
    );
    const difference: (
      values: IAutoMovieMotionFrameTarget.IEntity,
    ) => (t: number) => IAutoMovieMotionFrameSample = prepareDifferenceOf(
      scope,
      shape,
    );
    return (
      values: IAutoMovieMotionFrameTarget.IEntity,
    ): ((t: number) => IAutoMovieMotionFrameSample) => {
      const nearby: (t: number) => IAutoMovieMotionFrameSample =
        difference(values);
      if (analytic === null) return nearby;
      const exact: (t: number) => IAutoMovieMotionFrameSample | null =
        analytic(values);
      return (t: number): IAutoMovieMotionFrameSample =>
        exact(t) ?? nearby(t);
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

const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * The exact sample where every step of the target carries its derivatives
 * unchanged or from a reader; null as soon as one step cannot.
 */
function prepareAnalyticOf(
  scope: IAutoMovieMotionEntityReader.IScope,
  shape: IAutoMovieMotionFrameTarget.IEntity,
):
  | ((
      values: IAutoMovieMotionFrameTarget.IEntity,
    ) => (t: number) => IAutoMovieMotionFrameSample | null)
  | null {
  if (shape.type === "world")
    return (
      values: IAutoMovieMotionFrameTarget.IEntity,
    ): ((t: number) => IAutoMovieMotionFrameSample | null) => {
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
    const of: ReturnType<typeof prepareAnalyticOf> = prepareAnalyticOf(
      scope,
      shape.of,
    );
    if (of === null) return null;
    return (
      values: IAutoMovieMotionFrameTarget.IEntity,
    ): ((t: number) => IAutoMovieMotionFrameSample | null) => {
      const offset: Extract<
        IAutoMovieMotionFrameTarget.IEntity,
        { type: "offset" }
      > = values as Extract<
        IAutoMovieMotionFrameTarget.IEntity,
        { type: "offset" }
      >;
      const base: (t: number) => IAutoMovieMotionFrameSample | null = of(
        offset.of,
      );
      const composed: (
        base: IAutoMovieRigidTransform,
      ) => IAutoMovieRigidTransform = prepareCompose(offset.transform, "world");
      return (t: number): IAutoMovieMotionFrameSample | null => {
        const here: IAutoMovieMotionFrameSample | null = base(t);
        return here === null
          ? null
          : { ...here, transform: composed(here.transform) };
      };
    };
  }
  // A turn about a moving line has no carried rates: its sample is read by
  // differences of the transform.
  if (shape.type === "turn") return null;
  if (shape.type === "mirror") {
    if (shape.plane.type !== "world") return null;
    const of: ReturnType<typeof prepareAnalyticOf> = prepareAnalyticOf(
      scope,
      shape.of,
    );
    if (of === null) return null;
    return (
      values: IAutoMovieMotionFrameTarget.IEntity,
    ): ((t: number) => IAutoMovieMotionFrameSample | null) => {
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
      const base: (t: number) => IAutoMovieMotionFrameSample | null = of(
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
      return (t: number): IAutoMovieMotionFrameSample | null => {
        const here: IAutoMovieMotionFrameSample | null = base(t);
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
  const reader: IAutoMovieMotionEntityReader = scope.reader(
    shape.entity ?? scope.actor,
  );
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
  const rate: ((t: number) => IAutoMovieMotionFrameSample | null) | null =
    reader.rate(rated);
  if (rate === null) return null;
  return (): ((t: number) => IAutoMovieMotionFrameSample | null) => rate;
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
function prepareDifferenceOf(
  scope: IAutoMovieMotionEntityReader.IScope,
  shape: IAutoMovieMotionFrameTarget.IEntity,
): (
  values: IAutoMovieMotionFrameTarget.IEntity,
) => (t: number) => IAutoMovieMotionFrameSample {
  const step: number = AutoMovieEngineMotionFrame.STEP;
  const perSpan: number = 1 / (2 * step);
  const perSquare: number = 1 / (step * step);
  const transformOf: (
    values: IAutoMovieMotionFrameTarget.IEntity,
  ) => (t: number) => IAutoMovieRigidTransform =
    AutoMovieEngineMotionFrame.prepareTransformOf(scope, shape);
  const turnRate: (
    from: IAutoMovieQuaternion,
    to: IAutoMovieQuaternion,
  ) => IAutoMovieVector3 = prepareTurnRate(2 * step);
  return (
    values: IAutoMovieMotionFrameTarget.IEntity,
  ): ((t: number) => IAutoMovieMotionFrameSample) => {
    const transform: (t: number) => IAutoMovieRigidTransform =
      transformOf(values);
    return (t: number): IAutoMovieMotionFrameSample => {
      const before: IAutoMovieRigidTransform = transform(t - step);
      const here: IAutoMovieRigidTransform = transform(t);
      const after: IAutoMovieRigidTransform = transform(t + step);
      return {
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
      };
    };
  };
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
