import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineSweepRotation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanColliders } from "../../posture/internal/HumanColliders";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

/*
 * The entities an action context sees, as the engine's frame reader takes them
 * (`IAutoMovieMotionEntityReader.IScope`): the acting performer, read on its
 * own posture so far, and every other performer and prop through the context's
 * readers. Reads take film seconds, as every entity reader does.
 *
 * The acting performer's posture at an action second is the `before` reader's,
 * else the carrier's for an overlay, else the entry posture held still. Its
 * root answers `rate` from the carrier's own frame (`ICarrier.frame`) when the
 * posture is the carrier's and the carrier states one; every other rate is
 * null, so the engine differentiates centrally. Another performer and a prop
 * have no closed-form rate here.
 */
export function humanFrameScope(
  context: IAutoMovieMotionHumanActionContext,
  before?: (seconds: number) => IAutoMovieMotionHumanPosture,
): IAutoMovieMotionEntityReader.IScope {
  const actor: IAutoMovieMotionEntityReader = acting(context, before);
  return {
    actor: context.subject,
    reader: (entity: string): IAutoMovieMotionEntityReader =>
      entity === context.subject ? actor : other(context, entity),
  };
}

export namespace humanFrameScope {
  /*
   * A performer's reader over its performer reader: root, links, segments
   * and sites at film seconds, read as the performance shows them. Both an
   * action's context and the performance's own planning of entities that
   * read a performer read performers through it, so a site is framed alike.
   * Parameter entity: The performer's subject.
   * Parameter performer: The performer's reader.
   * Returns: The entity reader.
   */
  export function performer(
    entity: string,
    performer: IAutoMovieMotionHumanPerformerReader,
  ): IAutoMovieMotionEntityReader {
    function bone(film: number, name: AutoMovieHumanoidBone): IAutoMovieResolvedBone {
      return performer.bones(film, new Set([name])).get(name)!;
    }
    return {
      entity,
      root: (film: number): IAutoMovieRigidTransform => {
        const root: IAutoMovieMotionHumanActionContext.IRoot =
          performer.root(film);
        return {
          position: root.position,
          rotation: AutoMovieEngineQuaternion.fromAxisAngle(
            { x: 0, y: 1, z: 0 },
            root.yaw,
          ),
        };
      },
      link: (link: string, film: number): IAutoMovieRigidTransform =>
        placed(bone(film, link as AutoMovieHumanoidBone)),
      segment: (
        link: string,
        share: number,
        face: IAutoMovieMotionFrameTarget.ISegment["face"],
        film: number,
      ): IAutoMovieRigidTransform =>
        segmented(
          performer.body,
          (names: ReadonlySet<AutoMovieHumanoidBone>) =>
            performer.bones(film, new Set(names)),
          link as AutoMovieHumanoidBone,
          share,
          face,
        ),
      site: (site: string, film: number): IAutoMovieRigidTransform => {
        const surface: IAutoMovieHumanoidSurfaces.IFrame = region(
          performer.body,
          site,
        );
        return surfaced(surface, bone(film, surface.bone));
      },
      rate: (): null => null,
      cycle: (): undefined => undefined,
      instant: (): undefined => undefined,
      claims: (): [] => [],
      restsThrough: (): boolean => false,
    };
  }
}
/*
 * The acting performer's reader on its posture so far.
 */
function acting(
  context: IAutoMovieMotionHumanActionContext,
  before: ((seconds: number) => IAutoMovieMotionHumanPosture) | undefined,
): IAutoMovieMotionEntityReader {
  function posture(film: number): IAutoMovieMotionHumanPosture {
    const seconds: number = film - context.start;
    if (before !== undefined) return before(seconds);
    if (context.carrier !== undefined) return context.carrier.posture(seconds);
    return context.entry.posture;
  }
  function posed(
    film: number,
    names: ReadonlySet<AutoMovieHumanoidBone>,
  ): ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    return poseBones(
      context.body,
      resolveHumanPosture(context.body, posture(film)),
      undefined,
      new Set(names),
    );
  }
  function bone(
    film: number,
    name: AutoMovieHumanoidBone,
  ): IAutoMovieResolvedBone {
    return posed(film, new Set([name])).get(name)!;
  }
  return {
    entity: context.subject,
    root: (film: number): IAutoMovieRigidTransform => rooted(posture(film)),
    link: (link: string, film: number): IAutoMovieRigidTransform =>
      placed(bone(film, link as AutoMovieHumanoidBone)),
    segment: (
      link: string,
      share: number,
      face: IAutoMovieMotionFrameTarget.ISegment["face"],
      film: number,
    ): IAutoMovieRigidTransform =>
      segmented(
        context.body,
        (names: ReadonlySet<AutoMovieHumanoidBone>) => posed(film, names),
        link as AutoMovieHumanoidBone,
        share,
        face,
      ),
    site: (site: string, film: number): IAutoMovieRigidTransform => {
      const surface: IAutoMovieHumanoidSurfaces.IFrame = region(
        context.body,
        site,
      );
      return surfaced(surface, bone(film, surface.bone));
    },
    rate: (
      target: IAutoMovieMotionEntityReader.ITarget,
      film: number,
    ): IAutoMovieMotionFrameSample | null =>
      target.type === "root" &&
      before === undefined &&
      context.carrier?.frame !== undefined
        ? context.carrier.frame(film - context.start)
        : null,
    cycle: (): undefined => undefined,
    instant: (): undefined => undefined,
    claims: (): [] => [],
    restsThrough: (): boolean =>
      before === undefined && context.carrier === undefined,
  };
}

/*
 * Another performer's or a prop's reader. A subject the context knows as a
 * performer is read as one; any other is read as a prop, whose reader refuses
 * a subject the performance does not place.
 */
function other(
  context: IAutoMovieMotionHumanActionContext,
  entity: string,
): IAutoMovieMotionEntityReader {
  const performer: IAutoMovieMotionHumanPerformerReader | undefined =
    performerOf(context, entity);
  if (performer !== undefined) return humanFrameScope.performer(entity, performer);
  const prop: IAutoMovieMotionHumanPropReader = context.prop(entity);
  return {
    entity,
    root: (film: number): IAutoMovieRigidTransform => prop.frame(film),
    link: (link: string): never => {
      throw new Error(`The prop ${entity} has no rig link ${link} to read`);
    },
    site: (site: string, film: number): IAutoMovieRigidTransform => {
      if (prop.site === undefined)
        throw new Error(`The prop ${entity} reads no site ${site}`);
      return prop.site(site, film);
    },
    segment: (link: string): never => {
      throw new Error(`The prop ${entity} has no rig link ${link} to read`);
    },
    rate: (): null => null,
    cycle: (): undefined => undefined,
    instant: (): undefined => undefined,
    claims: (): [] => [],
    restsThrough: (film: number): boolean => prop.restsThrough?.(film) ?? false,
  };
}

/*
 * The context's reader of a performer, or none when the subject is not one: a
 * context refuses a subject it does not place as a performer, and that subject
 * is then read as a prop.
 */
function performerOf(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): IAutoMovieMotionHumanPerformerReader | undefined {
  try {
    return context.performer(subject);
  } catch {
    return undefined;
  }
}

/*
 * A body region's or socket's surface frame by name.
 */
function region(
  body: IAutoMovieMotionHumanBody,
  site: string,
): IAutoMovieHumanoidSurfaces.IFrame {
  const found: IAutoMovieHumanoidSurfaces.IFrame | undefined =
    (
      body.surfaces.regions as Partial<
        Record<string, IAutoMovieHumanoidSurfaces.IFrame>
      >
    )[site] ??
    (
      body.surfaces.sockets as Partial<
        Record<string, IAutoMovieHumanoidSurfaces.IFrame>
      >
    )[site];
  if (found === undefined)
    throw new Error(`The body has no region or socket ${site}`);
  return found;
}

/*
 * How far outside a link's colliders a ray starts to find their surface or
 * tip, metres: wider than any limb or trunk segment.
 */
const OUTSIDE: number = 1;

/*
 * A point along a link of a posed body (`IAutoMovieMotionFrameTarget.ISegment`).
 *
 * The link runs from its joint to its child's joint, the child the link's
 * longest at rest (the forearm of an upper arm, the middle finger's base of a
 * hand); a terminal link runs to its tip, where a ray along its own direction
 * from its parent meets its colliders' far end. On the axis the frame is the
 * link's own. On a face the origin is where a ray from outside along the
 * face's axis of the link's frame (front +Z, back −Z, left +X, right −X) first
 * meets the link's own colliders, +Y their outward normal there, +Z the link's
 * axis made square to it.
 */
function segmented(
  body: IAutoMovieMotionHumanBody,
  posed: (
    names: ReadonlySet<AutoMovieHumanoidBone>,
  ) => ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  link: AutoMovieHumanoidBone,
  share: number,
  face: IAutoMovieMotionFrameTarget.ISegment["face"],
): IAutoMovieRigidTransform {
  let child: AutoMovieHumanoidBone | undefined;
  let longest: number = -1;
  for (const [name, bone] of body.bones)
    if (bone.parent === link) {
      const length: number = AutoMovieEngineVector3.length(bone.rest.translation);
      if (length > longest) {
        longest = length;
        child = name;
      }
    }
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    posed(new Set(child === undefined ? [link] : [link, child]));
  const own: IAutoMovieResolvedBone = bones.get(link)!;
  const only: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    new Map([[link, own]]);
  const end: IAutoMovieVector3 =
    child !== undefined
      ? bones.get(child)!.worldPosition
      : tip(body, link, only, own, body.bones.get(link)!.rest.translation);
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    own.worldPosition,
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(end, own.worldPosition),
      share,
    ),
  );
  if (face === undefined)
    return { position: point, rotation: own.worldRotation };
  const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    own.worldRotation,
    face === "front"
      ? { x: 0, y: 0, z: 1 }
      : face === "back"
        ? { x: 0, y: 0, z: -1 }
        : face === "left"
          ? { x: 1, y: 0, z: 0 }
          : { x: -1, y: 0, z: 0 },
  );
  const hit: IAutoMovieMotionHumanColliders.IHit | undefined = HumanColliders.cast(
    body,
    only,
    AutoMovieEngineVector3.add(point, AutoMovieEngineVector3.scale(out, OUTSIDE)),
    AutoMovieEngineVector3.scale(out, -1),
    OUTSIDE,
  );
  if (hit === undefined)
    throw new Error(`The ${link}'s colliders have no ${face} face at ${share}`);
  const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(hit.normal);
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    end,
    own.worldPosition,
  );
  const z: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      axis,
      AutoMovieEngineVector3.scale(y, AutoMovieEngineVector3.dot(axis, y)),
    ),
  );
  const x: IAutoMovieVector3 = AutoMovieEngineVector3.cross(y, z);
  const rotation: number[] = [0, 0, 0, 1];
  AutoMovieEngineSweepRotation.fromBasis(
    [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z],
    0,
    3,
    6,
    rotation,
    0,
  );
  return {
    position: hit.point,
    rotation: {
      x: rotation[0]!,
      y: rotation[1]!,
      z: rotation[2]!,
      w: rotation[3]!,
    },
  };
}

/*
 * A terminal link's tip: where a ray along the link's own direction from its
 * parent (its rest offset, turned with it) meets the far end of its colliders.
 */
function tip(
  body: IAutoMovieMotionHumanBody,
  link: AutoMovieHumanoidBone,
  only: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  own: IAutoMovieResolvedBone,
  rest: IAutoMovieVector3,
): IAutoMovieVector3 {
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    own.worldRotation,
    AutoMovieEngineVector3.normalize(rest),
  );
  const hit: IAutoMovieMotionHumanColliders.IHit | undefined = HumanColliders.cast(
    body,
    only,
    AutoMovieEngineVector3.add(
      own.worldPosition,
      AutoMovieEngineVector3.scale(along, OUTSIDE),
    ),
    AutoMovieEngineVector3.scale(along, -1),
    OUTSIDE,
  );
  if (hit === undefined)
    throw new Error(`The ${link} has no colliders to end at`);
  return hit.point;
}

/*
 * A posture's root frame: its root, turned by its yaw, pitch and roll, then
 * carried round its whole-body turn (`rotation`) when it has one.
 */
function rooted(
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieRigidTransform {
  const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
  if (posture.rotation === undefined)
    return { position: posture.root, rotation: heading };
  const { about, turn } = posture.rotation;
  return {
    position: AutoMovieEngineVector3.add(
      about,
      AutoMovieEngineQuaternion.rotateVector(
        turn,
        AutoMovieEngineVector3.subtract(posture.root, about),
      ),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(turn, heading),
    ),
  };
}

/*
 * A posed bone's world frame.
 */
function placed(bone: IAutoMovieResolvedBone): IAutoMovieRigidTransform {
  return { position: bone.worldPosition, rotation: bone.worldRotation };
}

/*
 * A surface frame on its posed bone: origin at the surface point, +Y its
 * outward normal, +X the bone's +X (or, for a socket, its forward) made
 * orthogonal to the normal; the bone's +Z where +X lies along the normal.
 */
function surfaced(
  surface: IAutoMovieHumanoidSurfaces.IFrame,
  bone: IAutoMovieResolvedBone,
): IAutoMovieRigidTransform {
  const turn: IAutoMovieQuaternion = bone.worldRotation;
  const position: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    bone.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(turn, surface.point),
  );
  const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(turn, surface.normal),
  );
  function across(axis: IAutoMovieVector3): IAutoMovieVector3 {
    const world: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      turn,
      axis,
    );
    return AutoMovieEngineVector3.subtract(
      world,
      AutoMovieEngineVector3.scale(y, AutoMovieEngineVector3.dot(world, y)),
    );
  }
  let x: IAutoMovieVector3 = across(surface.forward ?? { x: 1, y: 0, z: 0 });
  if (AutoMovieEngineVector3.length(x) < 1e-6) x = across({ x: 0, y: 0, z: 1 });
  x = AutoMovieEngineVector3.normalize(x);
  const z: IAutoMovieVector3 = AutoMovieEngineVector3.cross(x, y);
  const columns: number[] = [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z];
  const out: number[] = [0, 0, 0, 1];
  AutoMovieEngineSweepRotation.fromBasis(columns, 0, 3, 6, out, 0);
  return {
    position,
    rotation: { x: out[0]!, y: out[1]!, z: out[2]!, w: out[3]! },
  };
}
