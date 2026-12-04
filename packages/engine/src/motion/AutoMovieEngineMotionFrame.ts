import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineRigidTransform } from "../math/AutoMovieEngineRigidTransform";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { motionFrameSurfacePatch } from "./internal/motionFrameSurfacePatch";
import { MOTION_TRAJECTORY_INTEGRATION_STEP } from "../internal/motion-trajectory/integration/MOTION_TRAJECTORY_INTEGRATION_STEP";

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
  export const STEP: number = MOTION_TRAJECTORY_INTEGRATION_STEP;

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
   *   site when it reaches that leaf. Each distinct named entity binds with
   *   the shape and supplies all of its leaves.
   *   Prepare the shape again if its scope changes.
   */
  export function prepareTransform<Input = unknown>(
    scope: IScope<Input>,
    shape: IAutoMovieMotionFrameTarget.IEntity,
  ): (
    values: IAutoMovieMotionFrameTarget.IEntity,
  ) => IAt<IAutoMovieRigidTransform, Input> {
    const plan = prepareFrame(scope, shape);
    return (values) => plan.bind(values, "transform").at;
  }

  /**
   * Prepare a target's world frame with its velocity, angular velocity and
   * acceleration.
   *
   * With fixed values, a tree composed entirely of `world` frames is
   * composed once and has zero rates. A root, link, segment
   * or site uses the entity reader's sample when its rate reader returns one.
   * A fixed world-axes offset preserves those rates. A fixed world mirror
   * applies the reflection H to velocity and acceleration and −H to angular
   * velocity, which is an axial vector.
   *
   * Other frames, unavailable analytic rates and all timed value providers
   * use transforms sampled one `STEP` of film time to either side of the
   * query. The origin's derivatives use central differences. Angular
   * velocity is the axis of the shorter world-space turn between the two
   * outer poses, scaled by its angle in radians divided by `2 * STEP`.
   *
   * It is made in two stages as {@link prepareTransform}: the scope and the
   * target's shape, then fixed values or a provider of values of that shape.
   * A provider receives each stencil second and the timed input, because its
   * values can contribute to every rate. The center value provider and its
   * value binding run before either neighboring value provider. Transform
   * evaluation then runs from the earlier to the later stencil instant.
   *
   * @param scope The performance's entities and the acting one.
   * @param shape The target's shape.
   * @returns The reader of the values of a read, giving the reader of a film
   *   second. Each sample owns its transform and all three rate vectors.
   *   It throws as the reader of {@link prepareTransform} does.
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
    const plan = prepareFrame(scope, shape);
    const step: number = STEP;
    const difference = prepareDifference(step);
    return (values): IAt<IAutoMovieMotionFrameSample, Input> => {
      if (typeof values === "function")
        return (t, input) => {
        const center = plan.bind(values(t, input), "center");
        const before = t - step;
        const after = t + step;
        return difference(
          copyTransform(
            center.neighbor!(values(before, input)).at(before, input),
          ),
          copyTransform(center.at(t, input)),
          center.neighbor!(values(after, input)).at(after, input),
        );
      };

      const fixed = plan.bind(values, "sample");
      if (plan.still)
        return (t, input) => ({
          transform: copyTransform(fixed.at(t, input)),
          velocity: AutoMovieEngineVector3.copy(STILL),
          angularVelocity: AutoMovieEngineVector3.copy(STILL),
          acceleration: AutoMovieEngineVector3.copy(STILL),
        });
      return (t, input) => {
        const sample = fixed.rate?.(t, input);
        return sample !== undefined && sample !== null
          ? copySample(sample)
          : difference(
              copyTransform(fixed.at(t - step, input)),
              copyTransform(fixed.at(t, input)),
              fixed.at(t + step, input),
            );
      };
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
   * Two active parents in a two-parent attachment use a closed form when
   * their mean is unique.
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
   */
  export function attach(
    attachment: IAttachment,
  ):
    | IAutoMovieMotionPreparationSuccess<IAttached>
    | IAutoMovieEngineRefusal<AttachRefusal> {
    const { child, time, parents } = attachment;
    if (!parents.length)
      return { success: false, type: "parents", axis: "parents", value: 0,
        feasible: null, fix: "Give at least one parent." };
    const offsets: IAutoMovieRigidTransform[] = [];
    let rest: IAutoMovieRigidTransform | undefined;
    const bases: IAutoMovieRigidTransform[] = [];
    const readers: Array<Pick<IParent, "frame" | "weight"> & {
      compose: (base: IAutoMovieRigidTransform) => IAutoMovieRigidTransform;
    }> = [];
    for (const [index, parent] of parents.entries()) {
      let offset = parent.offset;
      if (!offset) {
        const base = (bases[index] ??= parent.frame(time));
        if (parents.slice(0, index).some((other, i) =>
          Math.abs(AutoMovieEngineQuaternion.dot((bases[i] ??= other.frame(time)).rotation, base.rotation)) <= 8 * Number.EPSILON))
          return { success: false, type: "opposed", axis: `parents[${index}].offset`,
            value: 180, feasible: null, fix: "Give this parent's local offset." };
        offset = AutoMovieEngineRigidTransform.prepareRelative(base)(rest ??= child(time));
      }
      offsets.push(offset);
      readers.push({
        frame: parent.frame,
        weight: parent.weight,
        compose: prepareCompose(offset, "of"),
      });
    }
    const budget = {
      maxEntries: Math.max(16, parents.length * 4),
      maxSweeps: 32,
      orthogonalityTolerance: 64 * Number.EPSILON,
    };
    const difference = prepareDifference(STEP);
    const transform: IAttached["transform"] =
      readers.length === 2 ? readPair : readMany;
    function readPair(t: number): IAutoMovieRigidTransform {
      const left = readers[0]!;
      const right = readers[1]!;
      const leftWeight: number = left.weight(t);
      const rightWeight: number = right.weight(t);
      const maximum: number = Math.max(leftWeight, rightWeight);
      if (maximum === 0) return child(t);
      const leftScaled: number = leftWeight / maximum;
      const rightScaled: number = rightWeight / maximum;
      if (leftScaled === 0) return right.compose(right.frame(t));
      if (rightScaled === 0) return left.compose(left.frame(t));
      const total: number = leftScaled + rightScaled;
      const a: number = leftScaled / total;
      const b: number = rightScaled / total;
      const first: IAutoMovieRigidTransform = left.compose(left.frame(t));
      const second: IAutoMovieRigidTransform = right.compose(right.frame(t));
      return {
        position: {
          x: a * first.position.x + b * second.position.x,
          y: a * first.position.y + b * second.position.y,
          z: a * first.position.z + b * second.position.z,
        },
        rotation:
          meanAttachedPair(first.rotation, a, second.rotation, b) ??
          readRotation([
            weightedQuaternionRow(first.rotation, a),
            weightedQuaternionRow(second.rotation, b),
          ]),
      };
    }
    function readMany(t: number): IAutoMovieRigidTransform {
      const weights = readers.map((reader) => reader.weight(t));
      const maximum = weights.reduce((a, b) => Math.max(a, b), 0);
      if (maximum === 0) return child(t);
      const total = weights.reduce((sum, w) => sum + w / maximum, 0);
      const rows: number[][] = [];
      let position = { x: 0, y: 0, z: 0 };
      for (const [i, reader] of readers.entries()) {
        const share = weights[i]! / maximum / total;
        if (share === 0) continue;
        const frame = reader.compose(reader.frame(t));
        if (share === 1 && weights.every((w, j) => j === i || w === 0)) return frame;
        position = AutoMovieEngineVector3.add(position, AutoMovieEngineVector3.scale(frame.position, share));
        rows.push(weightedQuaternionRow(frame.rotation, share));
      }
      return { position, rotation: readRotation(rows) };
    }
    function readRotation(rows: number[][]): IAutoMovieQuaternion {
      // The leading right singular vector maximizes Markley's weighted squared dot products.
      const [x, y, z, w] = AutoMovieEngineMath.decomposeSingularMatrix(
        rows,
        budget,
      ).rightColumns[0]!;
      return { x, y, z, w };
    }
    return {
      success: true,
      value: {
        offsets,
        transform,
        sample: (t) =>
          difference(transform(t - STEP), transform(t), transform(t + STEP)),
      },
    };
  }
}

/** Markley et al. (2007), NASA NTRS 20070017872, Eq. 18. */
function meanAttachedPair(
  first: IAutoMovieQuaternion,
  a: number,
  second: IAutoMovieQuaternion,
  b: number,
): IAutoMovieQuaternion | undefined {
  const dot = AutoMovieEngineQuaternion.dot;
  // Keep the norms in the diagonal difference, so rounding during frame
  // composition has the same effect as on the singular-value path.
  const difference: number = a * dot(first, first) - b * dot(second, second);
  const cross: number = dot(first, second);
  const gap: number = Math.hypot(difference, 2 * Math.sqrt(a * b) * cross);
  if (gap === 0) return undefined;
  // Use the formula based on the stronger diagonal to avoid cancellation.
  const dominant: IAutoMovieQuaternion = difference >= 0 ? first : second;
  const other: IAutoMovieQuaternion = difference >= 0 ? second : first;
  const dominantScale: number = gap + Math.abs(difference);
  const otherScale: number = 2 * (difference >= 0 ? b : a) * cross;
  return AutoMovieEngineQuaternion.normalize({
    x: dominantScale * dominant.x + otherScale * other.x,
    y: dominantScale * dominant.y + otherScale * other.y,
    z: dominantScale * dominant.z + otherScale * other.z,
    w: dominantScale * dominant.w + otherScale * other.w,
  });
}

/** A quaternion observation weighted for the singular-value decomposition. */
function weightedQuaternionRow(
  { x, y, z, w }: IAutoMovieQuaternion,
  share: number,
): number[] {
  const scale: number = Math.sqrt(share);
  return [scale * x, scale * y, scale * z, scale * w];
}

type IAt<Value, Input> = (t: number, input?: Input) => Value;

const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const FLIP_X: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };

/** Bind a named reader and deliver its refusal on the original read path. */
function bindLeaf<Value, Input>(
  bind: () => IAt<Value, Input>,
): IAt<Value, Input> {
  const read = captureBinding(bind);
  return (t, input) => (input === undefined ? read()(t) : read()(t, input));
}

function captureBinding<Value>(bind: () => Value): () => Value {
  try {
    const bound = bind();
    return () => bound;
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}

function copyTransform(
  transform: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return {
    position: AutoMovieEngineVector3.copy(transform.position),
    rotation: AutoMovieEngineQuaternion.copy(transform.rotation),
  };
}

function copySample(
  sample: IAutoMovieMotionFrameSample,
): IAutoMovieMotionFrameSample {
  return {
    transform: copyTransform(sample.transform),
    velocity: AutoMovieEngineVector3.copy(sample.velocity),
    angularVelocity: AutoMovieEngineVector3.copy(sample.angularVelocity),
    acceleration: AutoMovieEngineVector3.copy(sample.acceleration),
  };
}

type FrameTarget = IAutoMovieMotionFrameTarget.IEntity;
type FrameMode = "transform" | "sample" | "fixed" | "center" | "neighbor";
type IBindFrame<Input> = (values: FrameTarget) => IFrameBinding<Input>;
type IReadFrame<Input> = IAt<IAutoMovieRigidTransform, Input>;
type IReadRate<Input> = IAt<IAutoMovieMotionFrameSample | null, Input>;

interface IFramePlan<Input> {
  still: boolean;
  bind(values: FrameTarget, mode: FrameMode): IFrameBinding<Input>;
}

interface IFrameBinding<Input> {
  at: IReadFrame<Input>;
  rate?: IReadRate<Input>;
  neighbor?: IBindFrame<Input>;
}

interface IEntityBinding<Input> {
  entity: string;
  first?: IEntityBinding<Input>;
  read?: () => AutoMovieEngineMotionFrame.IReader<Input>;
  bind(read: () => AutoMovieEngineMotionFrame.IReader<Input>): void;
}

type IRegisterFrame<Input> = (binding: IEntityBinding<Input>) => void;

/** Resolve each authored entity once, in the order it occurs in the shape. */
function prepareFrame<Input>(
  scope: AutoMovieEngineMotionFrame.IScope<Input>,
  shape: FrameTarget,
): IFramePlan<Input> {
  const requests: IEntityBinding<Input>[] = [];
  const plan = compileFrame<Input>(scope.actor, shape, (request) => {
    requests.push(request);
  });
  const sorted = requests
    .slice()
    .sort((a, b) => (a.entity < b.entity ? -1 : a.entity > b.entity ? 1 : 0));
  let first: IEntityBinding<Input> | undefined;
  for (const request of sorted) {
    if (first?.entity !== request.entity) first = request;
    else request.first = first;
  }
  for (const request of requests) {
    const entity = request.entity;
    const read =
      request.first === undefined
        ? (request.read = captureBinding(() => scope.reader(entity)))
        : request.first.read!;
    request.bind(read);
  }
  return plan;
}

/** Compile the shape; each value binding supplies only this read's parameters. */
function compileFrame<Input>(
  actor: string,
  shape: FrameTarget,
  register: IRegisterFrame<Input>,
): IFramePlan<Input> {
  switch (shape.type) {
    case "world":
      return {
        still: true,
        bind(values, mode) {
          const transform = (values as Extract<FrameTarget, { type: "world" }>)
            .transform;
          const fixed =
            mode === "transform" || mode === "neighbor"
              ? transform
              : copyTransform(transform);
          return {
            at: () => fixed,
            neighbor:
              mode === "center"
                ? (next) => this.bind(next, "neighbor")
                : undefined,
          };
        },
      };
    case "offset": {
      const of = compileFrame(actor, shape.of, register);
      const axes = shape.axes ?? "of";
      return {
        still: of.still,
        bind(values, mode) {
          const offset = values as Extract<FrameTarget, { type: "offset" }>;
          const base = of.bind(
            offset.of,
            axes === "of" ? withoutRate(mode) : mode,
          );
          function bindOffset(
            value: typeof offset,
            child: IFrameBinding<Input>,
            use: FrameMode,
          ): IFrameBinding<Input> {
            const transform =
              use === "transform" || use === "neighbor"
                ? value.transform
                : copyTransform(value.transform);
            const compose = prepareCompose(transform, value.axes ?? "of");
            const at: IReadFrame<Input> = (t, input) =>
              compose(child.at(t, input));
            const rate: IReadRate<Input> | undefined =
              child.rate === undefined
                ? undefined
                : (t, input) => {
                    const here = child.rate!(t, input);
                    return here === null
                      ? null
                      : { ...here, transform: compose(here.transform) };
                  };
            return bindFrame(of.still, use, at, rate, (next) => {
              const value = next as typeof offset;
              return bindOffset(value, child.neighbor!(value.of), "neighbor");
            });
          }
          return bindOffset(offset, base, mode);
        },
      };
    }
    case "surfacePatch": {
      type Patch = IAutoMovieMotionFrameTargetSurfacePatch<FrameTarget>;
      const of = compileFrame(actor, shape.of, register);
      const toward =
        shape.placement.type === "nearest"
          ? compileFrame(actor, shape.placement.toward, register)
          : undefined;
      const still = of.still && (toward?.still ?? true);
      return {
        still,
        bind(values, mode) {
          const patch = values as Patch;
          const childMode = withoutRate(mode);
          const base = of.bind(patch.of, childMode);
          const origin =
            patch.placement.type === "nearest"
              ? toward!.bind(patch.placement.toward, childMode)
              : undefined;
          function bindPatch(
            value: Patch,
            base: IFrameBinding<Input>,
            origin: IFrameBinding<Input> | undefined,
            use: FrameMode,
          ): IFrameBinding<Input> {
            const placement = value.placement;
            let at: IReadFrame<Input>;
            if (placement.type === "offset") {
              const offset = motionFrameSurfacePatch.prepareMotionFrameSurfaceOffset(placement);
              at = (t, input) => offset(base.at(t, input));
            } else {
              const nearest = motionFrameSurfacePatch.prepareMotionFrameSurfaceNearest(
                placement.radius,
              );
              at = (t, input) =>
                nearest(base.at(t, input), origin!.at(t, input).position);
            }
            return bindFrame(still, use, at, undefined, (next) => {
              const value = next as Patch;
              const child = base.neighbor!(value.of);
              const toward =
                value.placement.type === "nearest"
                  ? origin!.neighbor!(value.placement.toward)
                  : undefined;
              return bindPatch(value, child, toward, "neighbor");
            });
          }
          return bindPatch(patch, base, origin, mode);
        },
      };
    }
    case "mirror": {
      const of = compileFrame(actor, shape.of, register);
      const plane = compileFrame(actor, shape.plane, register);
      const still = of.still && plane.still;
      const fixedPlane = shape.plane.type === "world";
      return {
        still,
        bind(values, mode) {
          const mirror = values as Extract<FrameTarget, { type: "mirror" }>;
          const base = of.bind(
            mirror.of,
            fixedPlane ? mode : withoutRate(mode),
          );
          const glass = plane.bind(mirror.plane, withoutRate(mode));
          function bindMirror(
            base: IFrameBinding<Input>,
            glass: IFrameBinding<Input>,
            use: FrameMode,
            center?: {
              rotation: IAutoMovieQuaternion;
              halfTurn: IAutoMovieQuaternion;
            },
          ): IFrameBinding<Input> {
            let at: IReadFrame<Input>;
            let rate: IReadRate<Input> | undefined;
            let prepared: typeof center;
            if (
              plane.still &&
              (use === "sample" || use === "fixed" || fixedPlane)
            ) {
              const read = captureBinding(() => {
                const frame = glass.at(0);
                const rotation = frame.rotation;
                const halfTurn =
                  center !== undefined &&
                  sameRotation(rotation, center.rotation)
                    ? center.halfTurn
                    : mirrorHalfTurn(frame);
                return { origin: frame.position, rotation, halfTurn };
              });
              if (use === "center") prepared = read();
              at = (t, input) => {
                const frame = base.at(t, input);
                const { origin, halfTurn } = read();
                return reflect(frame, origin, halfTurn);
              };
              if (base.rate !== undefined)
                rate = (t, input) => {
                  const here = base.rate!(t, input);
                  if (here === null) return null;
                  const { origin, halfTurn } = read();
                  return reflectSample(here, origin, halfTurn);
                };
            } else
              at = (t, input) => {
                const frame = base.at(t, input);
                const mirror = glass.at(t, input);
                return reflect(frame, mirror.position, mirrorHalfTurn(mirror));
              };
            return bindFrame(still, use, at, rate, (next) => {
              const value = next as typeof mirror;
              return bindMirror(
                base.neighbor!(value.of),
                glass.neighbor!(value.plane),
                "neighbor",
                prepared,
              );
            });
          }
          return bindMirror(base, glass, mode);
        },
      };
    }
    case "turn": {
      const of = compileFrame(actor, shape.of, register);
      const from = compileFrame(actor, shape.from, register);
      const to = compileFrame(actor, shape.to, register);
      const still = of.still && from.still && to.still;
      return {
        still,
        bind(values, mode) {
          const turn = values as Extract<FrameTarget, { type: "turn" }>;
          const childMode = withoutRate(mode);
          const base = of.bind(turn.of, childMode);
          const tail = from.bind(turn.from, childMode);
          const head = to.bind(turn.to, childMode);
          function bindTurn(
            value: typeof turn,
            base: IFrameBinding<Input>,
            tail: IFrameBinding<Input>,
            head: IFrameBinding<Input>,
            use: FrameMode,
            center?: IPreparedTurn,
          ): IFrameBinding<Input> {
            const degrees = value.degrees;
            const angle =
              center?.degrees === degrees ? center : prepareTurnAngle(degrees);
            let at: IReadFrame<Input>;
            if (
              (use === "sample" || use === "fixed") &&
              from.still &&
              to.still
            ) {
              const line = captureBinding(() => {
                const origin = tail.at(0).position;
                return {
                  origin,
                  rotation: turnRotation(origin, head.at(0).position, angle),
                };
              });
              at = (t, input) => {
                const frame = base.at(t, input);
                const { origin, rotation } = line();
                return turnAbout(frame, origin, rotation);
              };
            } else {
              at = (t, input) => {
                const frame = base.at(t, input);
                const origin = tail.at(t, input).position;
                return turnAbout(
                  frame,
                  origin,
                  turnRotation(origin, head.at(t, input).position, angle),
                );
              };
            }
            return bindFrame(still, use, at, undefined, (next) => {
              const value = next as typeof turn;
              return bindTurn(
                value,
                base.neighbor!(value.of),
                tail.neighbor!(value.from),
                head.neighbor!(value.to),
                "neighbor",
                angle,
              );
            });
          }
          return bindTurn(turn, base, tail, head, mode);
        },
      };
    }
    case "root":
    case "link":
    case "segment":
    case "site": {
      const { entity = actor, ...target } = shape;
      let at: IReadFrame<Input>;
      let read: () => AutoMovieEngineMotionFrame.IReader<Input>;
      register({
        entity,
        bind(bound) {
          read = bound;
          at = bindLeaf(() => {
            const reader = bound();
            switch (target.type) {
              case "root":
                return (t, input) =>
                  input === undefined ? reader.root(t) : reader.root(t, input);
              case "link":
                return reader.link(target.link);
              case "segment":
                return reader.segment(target.link, target.share, target.face);
              case "site":
                return reader.site(target.site);
            }
          });
        },
      });
      return {
        still: false,
        bind(_values, mode) {
          return {
            at,
            rate:
              mode === "sample"
                ? bindLeaf(() => read().rate(target))
                : undefined,
            neighbor:
              mode === "center"
                ? (next) => this.bind(next, "neighbor")
                : undefined,
          };
        },
      };
    }
  }
}

function withoutRate(mode: FrameMode): FrameMode {
  return mode === "sample" ? "fixed" : mode;
}

/** Evaluate a still composition once and defer its geometric refusal to read. */
function bindFrame<Input>(
  still: boolean,
  mode: FrameMode,
  at: IReadFrame<Input>,
  rate: IReadRate<Input> | undefined,
  neighbor: IBindFrame<Input>,
): IFrameBinding<Input> {
  if (still && (mode === "sample" || mode === "fixed"))
    return { at: captureBinding(() => at(0)) };
  return { at, rate, neighbor: mode === "center" ? neighbor : undefined };
}

function sameRotation(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w;
}

function reflectSample(
  sample: IAutoMovieMotionFrameSample,
  origin: IAutoMovieVector3,
  normal: IAutoMovieQuaternion,
): IAutoMovieMotionFrameSample {
  function mirrored(v: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      v,
      AutoMovieEngineVector3.scale(
        normal,
        2 * AutoMovieEngineVector3.dot(v, normal),
      ),
    );
  }
  return {
    transform: reflect(sample.transform, origin, normal),
    velocity: mirrored(sample.velocity),
    angularVelocity: AutoMovieEngineVector3.scale(
      mirrored(sample.angularVelocity),
      -1,
    ),
    acceleration: mirrored(sample.acceleration),
  };
}

interface IPreparedTurn {
  degrees: number;
  sine: number;
  cosine: number;
}

/** Prepare the angle independently of the axis through the timed endpoints. */
function prepareTurnAngle(degrees: number): IPreparedTurn {
  // Godot 7c97c297793ce, core/math/quaternion.cpp, Quaternion(axis, angle).
  const half: number = (degrees * AutoMovieEngineQuaternion.DEG2RAD) / 2;
  return { degrees, sine: Math.sin(half), cosine: Math.cos(half) };
}

/* Prepare the line rotation, refusing coincident endpoints. */
function turnRotation(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  angle: IPreparedTurn,
): IAutoMovieQuaternion {
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, from);
  const length: number = AutoMovieEngineVector3.length(line);
  if (!(length > 0))
    throw new RangeError(
      "a turn frame needs its from and to targets apart; fix: name two targets at different points",
    );
  return {
    x: (line.x / length) * angle.sine,
    y: (line.y / length) * angle.sine,
    z: (line.z / length) * angle.sine,
    w: angle.cosine,
  };
}

function turnAbout(
  frame: IAutoMovieRigidTransform,
  from: IAutoMovieVector3,
  turn: IAutoMovieQuaternion,
): IAutoMovieRigidTransform {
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
): (from: IAutoMovieQuaternion, to: IAutoMovieQuaternion) => IAutoMovieVector3 {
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
    if (sine === 0) return AutoMovieEngineVector3.copy(STILL);
    const angle: number = 2 * Math.atan2(sine, delta.w * sign);
    return AutoMovieEngineVector3.scale(vector, angle / (sine * span));
  };
}

/*
 * The mirror plane's world +Y normal as a half-turn quaternion.
 */
function mirrorHalfTurn(frame: IAutoMovieRigidTransform): IAutoMovieQuaternion {
  const normal = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: 1,
      z: 0,
    }),
  );
  return { ...normal, w: 0 };
}

/*
 * A frame reflected in the plane through a mirror frame's origin square to its
 * +Y. The reflection H = I − 2nnᵀ is −(half turn about n) and negating X is
 * −(half turn about X), so H·R·diag(−1, 1, 1) is the proper rotation
 * q_n·q·q_x with q_n = (n, 0) and q_x = (1, 0, 0, 0).
 */
function reflect(
  frame: IAutoMovieRigidTransform,
  origin: IAutoMovieVector3,
  halfTurn: IAutoMovieQuaternion,
): IAutoMovieRigidTransform {
  const depth: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(frame.position, origin),
    halfTurn,
  );
  return {
    position: AutoMovieEngineVector3.subtract(
      frame.position,
      AutoMovieEngineVector3.scale(halfTurn, 2 * depth),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(halfTurn, frame.rotation),
        FLIP_X,
      ),
    ),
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
