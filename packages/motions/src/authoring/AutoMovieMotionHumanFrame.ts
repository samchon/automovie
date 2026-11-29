import {
  AutoMovieEngineMotionFrame,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSweepRotation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionTarget,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanTarget } from "../compose/internal/AutoMovieMotionHumanTarget";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { humanFrameScope } from "./internal/humanFrameScope";

/**
 * Reads the frames an action is directed at, by what carries them, at a second
 * of the action: the world, an entity's root, a site or a rig link of any
 * entity, an offset from another frame, another frame's reflection in a
 * mirror, a default place in the performer's proportions, the surface under a
 * point, a prop a hand holds, or a point of a prop a body wears.
 *
 * A frame target is a reference, so a frame read at a later second has moved
 * with what it names. The acting performer's own body is read on its posture so
 * far: the reader the caller passes (`before`), else the carrier's for an
 * overlay, else its entry posture held still. Another performer and a prop are
 * read as the placed performance shows them. A place, a surface and a held prop
 * are first resolved to a frame any entity reader can answer
 * (`IAutoMovieMotionFrameTarget.IEntity`), and every read then goes through the
 * engine's one frame evaluator (`AutoMovieEngineMotionFrame`), so a human law
 * and a non-human one read the same frame the same way.
 */
export namespace AutoMovieMotionHumanFrame {
  /**
   * A frame target's world frame at a second of the action.
   *
   * @param context The action's context.
   * @param props The target, the second, the reader of the posture so far and
   *   the reaction delay.
   * @returns The frame, world metres.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `target.prop`) for
   *   a held prop no hand of the performer holds at its entry, `participant`
   *   (axis `target.prop`) for a worn prop nobody wears at the second, and
   *   `affordance` (axis `target.site`) for a worn prop's site it lacks.
   * @throws {Error} When the target names an entity, a link or a site the
   *   performance does not have.
   */
  export function at(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IAt,
  ): IAutoMovieRigidTransform {
    return AutoMovieEngineMotionFrame.transform(
      scoped(context, props.before, props.delay),
      entity(context, props.target, context.start + props.seconds),
      context.start + props.seconds,
    );
  }

  /**
   * A frame target's world frame at a second of the action, with its velocity,
   * angular velocity and acceleration.
   *
   * The derivatives are the carrier's own closed form for the acting
   * performer's root over a carrier that states one, and central differences of
   * the frame at the engine's plan step otherwise
   * (`AutoMovieEngineMotionFrame.sample`). A command that moves with its frame
   * (a give, a warp to a moving target, a ride's lean) reads this.
   *
   * @param context The action's context.
   * @param props The target, the second, the reader of the posture so far and
   *   the reaction delay.
   * @returns The sample: world metres, metres per second, radians per second
   *   and metres per second squared.
   * @throws {AutoMovieMotionHumanRefusal} As {@link at}.
   * @throws {Error} As {@link at}.
   */
  export function sample(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IAt,
  ): IAutoMovieMotionFrameSample {
    return AutoMovieEngineMotionFrame.sample(
      scoped(context, props.before, props.delay),
      entity(context, props.target, context.start + props.seconds),
      context.start + props.seconds,
    );
  }

  /**
   * A frame target expressed in another target's frame at a second: for a law
   * that must hold a path in a moving frame, such as a stroke in the shoulder's
   * frame while the root travels.
   *
   * @param context The action's context.
   * @param props The target, the frame it is expressed in, the second and the
   *   reader of the posture so far.
   * @returns The target's frame relative to `in`, metres.
   * @throws {AutoMovieMotionHumanRefusal} As {@link at}.
   * @throws {Error} As {@link at}.
   */
  export function relative(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IRelative,
  ): IAutoMovieRigidTransform {
    const of: IAutoMovieRigidTransform = at(context, {
      target: props.target,
      seconds: props.seconds,
      ...(props.before === undefined ? {} : { before: props.before }),
    });
    const base: IAutoMovieRigidTransform = at(context, {
      target: props.in,
      seconds: props.seconds,
      ...(props.before === undefined ? {} : { before: props.before }),
    });
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      base.rotation,
    );
    return {
      position: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(of.position, base.position),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(inverse, of.rotation),
      ),
    };
  }

  /**
   * A legacy target parameter as a frame target.
   *
   * Another person's region becomes that performer's site, the performer's own
   * region its own site, a prop its affordance site or, with no point, its
   * root, and a world point a world frame there: in world axes, or yawed to the
   * performer's entry heading with `facing` `entry`.
   *
   * @param context The action's context, whose entry heading `entry` reads.
   * @param props The legacy target and the facing.
   * @returns The frame target.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `target`) for a
   *   target that names nothing to read (`none`).
   */
  export function of(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IOf,
  ): IAutoMovieMotionFrameTarget {
    const target: IAutoMovieMotionTarget = props.target;
    switch (target.kind) {
      case "person":
        return { type: "site", entity: target.subject, site: target.region };
      case "self":
        return { type: "site", site: target.region };
      case "prop":
        return { type: "site", entity: target.subject, site: target.point };
      case "point":
        // The point in its own frame (world, the performer's or in
        // statures), placed as every legacy point target is.
        return {
          type: "world",
          transform: {
            position: AutoMovieMotionHumanTarget.resolve(
              context,
              target,
              0,
              context.entry.posture,
              AutoMovieMotionHumanTarget.DEFAULTS.ahead,
            ).point,
            rotation:
              props.facing === "entry"
                ? AutoMovieEngineQuaternion.fromAxisAngle(
                    { x: 0, y: 1, z: 0 },
                    context.entry.posture.yaw,
                  )
                : AutoMovieEngineQuaternion.identity(),
          },
        };
      case "none":
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "target",
          value: target,
          reason: "the target names nothing a frame can be read on",
          fix: "name a person, a prop or a point",
        });
    }
  }
}

/*
 * The engine's scope of the context's entities, reading another performer a
 * reaction delay earlier when one is given.
 */
function scoped(
  context: IAutoMovieMotionHumanActionContext,
  before: IAutoMovieMotionHumanFrame.IAt["before"],
  delay: number | undefined,
): IAutoMovieMotionEntityReader.IScope {
  const scope: IAutoMovieMotionEntityReader.IScope = humanFrameScope(
    context,
    before,
  );
  if (delay === undefined || delay === 0) return scope;
  return {
    actor: scope.actor,
    reader: (subject: string): IAutoMovieMotionEntityReader => {
      const reader: IAutoMovieMotionEntityReader = scope.reader(subject);
      if (subject === scope.actor || !performs(context, subject)) return reader;
      return {
        ...reader,
        root: (film: number): IAutoMovieRigidTransform =>
          reader.root(film - delay),
        link: (link: string, film: number): IAutoMovieRigidTransform =>
          reader.link(link, film - delay),
        site: (site: string, film: number): IAutoMovieRigidTransform =>
          reader.site(site, film - delay),
      };
    },
  };
}

/*
 * Whether the context places a subject as a performer.
 */
function performs(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): boolean {
  try {
    context.performer(subject);
    return true;
  } catch {
    return false;
  }
}

/*
 * A frame target as one the engine reads at a film second: a place, a surface,
 * a held prop and a worn prop resolved, an offset's base and a mirror's two
 * frames resolved in turn.
 */
function entity(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  seconds: number,
): IAutoMovieMotionFrameTarget.IEntity {
  switch (target.type) {
    case "world":
    case "root":
    case "site":
    case "link":
    case "segment":
      return target;
    case "offset":
      return { ...target, of: entity(context, target.of, seconds) };
    case "mirror":
      return {
        ...target,
        of: entity(context, target.of, seconds),
        plane: entity(context, target.plane, seconds),
      };
    case "place":
      return place(context, target);
    case "surface":
      // The ground plane under the point, its +Y up. A deck or terrain a
      // support declares joins with the support reader.
      return {
        type: "world",
        transform: {
          position: { x: target.under.x, y: 0, z: target.under.z },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      };
    case "held":
      return held(context, target.prop);
    case "worn":
      return worn(context, target, seconds);
  }
}

/*
 * A point of a worn prop, as offsets on the wearing bone: the prop's wear
 * offset in the bone's posed frame, then the site's frame in the prop's frame
 * at the read second. Refused for a prop nobody wears then, or one held or
 * mounted instead, and for a site the prop does not have.
 */
function worn(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget.IWorn,
  seconds: number,
): IAutoMovieMotionFrameTarget.IOffset<IAutoMovieMotionFrameTarget.IEntity> {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(target.prop);
  const wear: IAutoMovieMotionHumanProp.IWorn | undefined = reader.prop.worn;
  if (
    wear === undefined ||
    reader.holderAt?.(seconds) !== undefined ||
    reader.mountAt?.(seconds) !== undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "target.prop",
      value: target.prop,
      reason: `nobody wears ${target.prop} at ${seconds} s`,
      fix: "put the prop on in an earlier action, or name it held or by its root",
    });
  const bone: IAutoMovieMotionFrameTarget.IOffset<IAutoMovieMotionFrameTarget.IEntity> =
    {
      type: "offset",
      of: {
        type: "link",
        ...(wear.subject === context.subject ? {} : { entity: wear.subject }),
        link: wear.bone,
      },
      transform: wear.offset,
    };
  if (target.site === undefined) return bone;
  const site: IAutoMovieRigidTransform | undefined = reader.site?.(
    target.site,
    seconds,
  );
  if (site === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "target.site",
      value: target.site,
      reason: `${target.prop} has no site ${target.site}`,
      fix: "name a site the prop declares, or its origin",
    });
  const frame: IAutoMovieRigidTransform = reader.frame(seconds);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frame.rotation,
  );
  return {
    type: "offset",
    of: bone,
    transform: {
      position: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(site.position, frame.position),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(inverse, site.rotation),
      ),
    },
  };
}

/*
 * A default place, taken in the performer's floor frame at its entry: the
 * place's point and normal (`AutoMovieMotionHumanTarget.fallback`), +X the
 * performer's left made orthogonal to the normal. A side moves a place that
 * states no lateral offset before that shoulder.
 */
function place(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget.IPlace,
): IAutoMovieMotionFrameTarget.IWorld {
  const defaults: IAutoMovieMotionHumanTarget.IDefault =
    AutoMovieMotionHumanTarget.DEFAULTS[target.name];
  const side: AutoMovieHumanSide | undefined = target.side;
  const shifted: IAutoMovieMotionHumanTarget.IDefault =
    side === undefined || defaults.lateral !== undefined
      ? defaults
      : { ...defaults, lateral: side === "left" ? 1 : -1 };
  const placed: IAutoMovieMotionHumanTarget.IPlace =
    AutoMovieMotionHumanTarget.fallback(
      context.body,
      context.entry.posture,
      shifted,
    );
  const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(placed.normal);
  const left: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 0, y: 1, z: 0 },
      context.entry.posture.yaw,
    ),
    { x: 1, y: 0, z: 0 },
  );
  const x: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      left,
      AutoMovieEngineVector3.scale(y, AutoMovieEngineVector3.dot(left, y)),
    ),
  );
  const z: IAutoMovieVector3 = AutoMovieEngineVector3.cross(x, y);
  const out: number[] = [0, 0, 0, 1];
  AutoMovieEngineSweepRotation.fromBasis(
    [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z],
    0,
    3,
    6,
    out,
    0,
  );
  return {
    type: "world",
    transform: {
      position: placed.point,
      rotation: { x: out[0]!, y: out[1]!, z: out[2]!, w: out[3]! },
    },
  };
}

/*
 * A prop the performer holds at its entry, as an offset on the holding hand:
 * the prop's frame in the hand's frame at the entry (its custody offset), so
 * the frame follows the hand the action moves. Refused for a prop no hand
 * holds.
 */
function held(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
): IAutoMovieMotionFrameTarget.IOffset<IAutoMovieMotionFrameTarget.ILink> {
  const side: AutoMovieHumanSide | undefined =
    context.entry.holds.left === prop
      ? "left"
      : context.entry.holds.right === prop
        ? "right"
        : undefined;
  if (side === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "target.prop",
      value: prop,
      reason: `no hand holds ${prop} as the action begins`,
      fix: "take hold of the prop in an earlier action, or name its root",
    });
  const link: IAutoMovieMotionFrameTarget.ILink = {
    type: "link",
    link: `${side}Hand`,
  };
  const scope: IAutoMovieMotionEntityReader.IScope = humanFrameScope(context);
  const hand: IAutoMovieRigidTransform = AutoMovieEngineMotionFrame.transform(
    scope,
    link,
    context.start,
  );
  const item: IAutoMovieRigidTransform = context
    .prop(prop)
    .frame(context.start);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hand.rotation,
  );
  return {
    type: "offset",
    of: link,
    transform: {
      position: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(item.position, hand.position),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(inverse, item.rotation),
      ),
    },
  };
}
