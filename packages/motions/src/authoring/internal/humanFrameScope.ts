import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineSweepRotation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { HumanColliders } from "../../posture/internal/HumanColliders";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { IHumanColliderPlacementPlaced } from "../../posture/internal/IHumanColliderPlacementPlaced";
import { humanStageCapBeneath } from "../../compose/internal/motionHumanStageCap";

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
   * A posture's root frame in the world: its root turned by its yaw, pitch
   * and roll, carried round its whole-body turn when it has one. Every reader
   * of a posture's root reads it here, so a carrier and a performer agree.
   * Parameter posture: The posture.
   * Returns: The root frame, world metres.
   */
  export function root(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieRigidTransform {
    return rooted(posture);
  }

  /*
   * A posture's posed bones on a body, memoised per body and posture object:
   * the whole body when `requested` is absent, else the requested bones
   * resolved exactly. Every owner that poses the acting performer's own
   * posture reads it here, so one posture is resolved once however many
   * owners read it at a second.
   * Parameter body: The body.
   * Parameter posture: The posture, never mutated after it is read.
   * Parameter requested: The bones a read needs; the whole body when absent.
   * Returns: The posed bones.
   */
  export function posed(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    requested?: ReadonlySet<AutoMovieHumanoidBone>,
  ): ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    return posedOf(body, posture, requested);
  }

  /*
   * A performer's body colliders placed in the world at an action second, as
   * closure solids (`IAutoMovieCurlChainUntilContact.ICollider`): the acting
   * performer's on its posture so far (the `before` reader's, else the
   * carrier's, else the entry posture), another performer's on their
   * displayed bones a reaction `delay` earlier, exactly where the frame
   * readers place their links, segments and sites. Bones listed in `without`
   * (the closing hand and its forearm) are left out. Owners read it; the
   * action context and the entity reader do not offer it.
   * Parameter context: The occurrence's context.
   * Parameter props: The performer (the acting one when absent), the action
   * second, the posture so far, the delay and the bones left out.
   * Returns: The placed solids.
   * When the subject is no performer of the context.
   */
  export function colliders(
    context: IAutoMovieMotionHumanActionContext,
    props: {
      entity?: string;
      seconds: number;
      before?: (seconds: number) => IAutoMovieMotionHumanPosture;
      delay?: number;
      without?: ReadonlySet<AutoMovieHumanoidBone>;
    },
  ): IAutoMovieCurlChainUntilContact.ICollider[] {
    const { body, bones } = placedBody(context, props);
    return HumanColliderPlacement(body, bones)
      .filter(
        (part: IHumanColliderPlacementPlaced): boolean =>
          props.without?.has(part.bone) !== true,
      )
      .flatMap((part: IHumanColliderPlacementPlaced) =>
        part.shapes.map(
          (
            shape: IAutoMoviePhysicalShape,
          ): IAutoMovieCurlChainUntilContact.ICollider => ({
            shape,
            frame: part.pose,
          }),
        ),
      );
  }

  /*
   * Where a ray first meets a performer's body colliders at an action second,
   * placed as `colliders` places them, testing only the colliders of the
   * named links when `links` is given (`HumanColliders.cast`).
   * Parameter context: The occurrence's context.
   * Parameter props: The performer, the action second, the posture so far,
   * the delay, the ray and the links.
   * Returns: The hit, or none when the ray passes the body within its reach.
   * When the subject is no performer of the context.
   */
  export function cast(
    context: IAutoMovieMotionHumanActionContext,
    props: {
      entity?: string;
      seconds: number;
      before?: (seconds: number) => IAutoMovieMotionHumanPosture;
      delay?: number;
      from: IAutoMovieVector3;
      direction: IAutoMovieVector3;
      reach: number;
      links?: readonly AutoMovieHumanoidBone[];
    },
  ): IAutoMovieMotionHumanColliders.IHit | undefined {
    const { body, bones } = placedBody(context, props);
    const tested: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      props.links === undefined
        ? bones
        : new Map(
            props.links
              .filter((link: AutoMovieHumanoidBone): boolean => bones.has(link))
              .map((link: AutoMovieHumanoidBone) => [link, bones.get(link)!]),
          );
    return HumanColliders.cast(
      body,
      tested,
      props.from,
      props.direction,
      props.reach,
    );
  }

  /*
   * A performer's reader over its performer reader: root, links, segments
   * and sites at film seconds, read as the performance shows them. Both an
   * action's context and the performance's own planning of entities that
   * read a performer read performers through it, so a site is framed alike.
   * A modifier that reads them sees their stages before its own
   * (`motionHumanStageCap`).
   * Parameter entity: The performer's subject.
   * Parameter performer: The performer's reader.
   * Returns: The entity reader.
   */
  export function performer(
    entity: string,
    performer: IAutoMovieMotionHumanPerformerReader,
  ): IAutoMovieMotionEntityReader {
    function bones(
      film: number,
      names: ReadonlySet<AutoMovieHumanoidBone>,
    ): ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
      return humanStageCapBeneath(() =>
        performer.bones(film, new Set(names)),
      );
    }
    function bone(
      film: number,
      name: AutoMovieHumanoidBone,
    ): IAutoMovieResolvedBone {
      return bones(film, new Set([name])).get(name)!;
    }
    return {
      entity,
      root: (film: number): IAutoMovieRigidTransform => {
        const root: IAutoMovieMotionHumanActionContext.IRoot =
          humanStageCapBeneath(() => performer.root(film));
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
        face: IAutoMovieMotionFrameTargetSegment["face"],
        film: number,
      ): IAutoMovieRigidTransform =>
        segmented(
          performer.body,
          (names: ReadonlySet<AutoMovieHumanoidBone>) => bones(film, names),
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
 * A performer's body and its posed bones at an action second: the acting
 * performer on its posture so far, another on their displayed bones a delay
 * earlier, beneath the stage of a modifier reading them.
 */
function placedBody(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    entity?: string;
    seconds: number;
    before?: (seconds: number) => IAutoMovieMotionHumanPosture;
    delay?: number;
    links?: readonly AutoMovieHumanoidBone[];
  },
): {
  body: IAutoMovieMotionHumanBody;
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
} {
  const entity: string = props.entity ?? context.subject;
  if (entity === context.subject) {
    const posture: IAutoMovieMotionHumanPosture = postureOf(
      context,
      props.before,
      props.seconds,
    );
    // Only the links a read tests are resolved exactly, as the acting reader
    // resolves them.
    return {
      body: context.body,
      bones: posedOf(
        context.body,
        posture,
        props.links === undefined ? undefined : new Set(props.links),
      ),
    };
  }
  const reader: IAutoMovieMotionHumanPerformerReader | undefined = performerOf(
    context,
    entity,
  );
  if (reader === undefined)
    throw new Error(`The context has no performer ${entity} to place`);
  return {
    body: reader.body,
    bones: humanStageCapBeneath(() =>
      reader.bones(context.start + props.seconds - (props.delay ?? 0)),
    ),
  };
}

/*
 * A posture's posed bones on its body, memoised per body and posture: the
 * whole body when `requested` is absent, else only the requested bones
 * resolved exactly (`resolveHumanPosture`; a world limb goal no
 * requested bone depends on may stay unfitted). Postures are never mutated,
 * so one posture object read by many frames at one second (a law's targets,
 * a hit, a place) is resolved once; a whole-body pose already resolved serves
 * every requested read of the same posture.
 */
function posedOf(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  requested: ReadonlySet<AutoMovieHumanoidBone> | undefined,
): ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  let byPosture:
    | WeakMap<
        IAutoMovieMotionHumanPosture,
        Map<string, ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>>
      >
    | undefined = POSED.get(body);
  if (byPosture === undefined) {
    byPosture = new WeakMap();
    POSED.set(body, byPosture);
  }
  let byRequest:
    | Map<string, ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>>
    | undefined = byPosture.get(posture);
  if (byRequest === undefined) {
    byRequest = new Map();
    byPosture.set(posture, byRequest);
  }
  const whole = byRequest.get(WHOLE);
  if (whole !== undefined) return whole;
  const key: string =
    requested === undefined
      ? WHOLE
      : [...requested]
          .sort((a: string, b: string): number => a.localeCompare(b))
          .join(",");
  const known = byRequest.get(key);
  if (known !== undefined) return known;
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    requested === undefined
      ? poseBones(body, resolveHumanPosture(body, posture).pose)
      : poseBones(
          body,
          resolveHumanPosture(
            body,
            posture,
            undefined,
            {},
            undefined,
            requested,
          ).pose,
          undefined,
          requested,
        );
  byRequest.set(key, bones);
  return bones;
}

/*
 * The posed bones resolved so far, by body, posture and request; weakly held,
 * so they go with the postures that produced them.
 */
const POSED: WeakMap<
  IAutoMovieMotionHumanBody,
  WeakMap<
    IAutoMovieMotionHumanPosture,
    Map<string, ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>>
  >
> = new WeakMap();

/*
 * The request key of a whole-body pose.
 */
const WHOLE: string = "*";

/*
 * The acting performer's posture at an action second: the `before` reader's,
 * else the carrier's for an overlay, else the entry posture held still.
 */
function postureOf(
  context: IAutoMovieMotionHumanActionContext,
  before: ((seconds: number) => IAutoMovieMotionHumanPosture) | undefined,
  seconds: number,
): IAutoMovieMotionHumanPosture {
  if (before !== undefined) return before(seconds);
  if (context.carrier !== undefined) return context.carrier.posture(seconds);
  return context.entry.posture;
}

/*
 * The acting performer's reader on its posture so far.
 */
function acting(
  context: IAutoMovieMotionHumanActionContext,
  before: ((seconds: number) => IAutoMovieMotionHumanPosture) | undefined,
): IAutoMovieMotionEntityReader {
  function posture(film: number): IAutoMovieMotionHumanPosture {
    return postureOf(context, before, film - context.start);
  }
  function posed(
    film: number,
    names: ReadonlySet<AutoMovieHumanoidBone>,
  ): ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    return posedOf(context.body, posture(film), names);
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
      face: IAutoMovieMotionFrameTargetSegment["face"],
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
  if (performer !== undefined)
    return humanFrameScope.performer(entity, performer);
  const prop: IAutoMovieMotionHumanPropReader = context.prop(entity);
  return {
    entity,
    root: (film: number): IAutoMovieRigidTransform => prop.frame(film),
    link: (link: string): never => {
      throw new Error(`The prop ${entity} has no rig link ${link} to read`);
    },
    site: (site: string, film: number): IAutoMovieRigidTransform => {
      if (prop.site !== undefined) return prop.site(site, film);
      // A prop placed without a site reader is rigid: its declared
      // affordance's frame rides its displayed frame.
      const declared: IAutoMovieAffordance | undefined =
        prop.prop.affordances?.find(
          (a: IAutoMovieAffordance): boolean => a.id === site,
        );
      if (declared === undefined)
        throw new Error(`The prop ${entity} reads no site ${site}`);
      const frame: IAutoMovieRigidTransform = prop.frame(film);
      return {
        position: AutoMovieEngineVector3.add(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(
            frame.rotation,
            declared.frame.translation,
          ),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            frame.rotation,
            declared.frame.rotation,
          ),
        ),
      };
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
 * A point along a link of a posed body (`IAutoMovieMotionFrameTargetSegment`).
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
  face: IAutoMovieMotionFrameTargetSegment["face"],
): IAutoMovieRigidTransform {
  let child: AutoMovieHumanoidBone | undefined;
  let longest: number = -1;
  for (const bone of body.topology.childrenByParent.get(link) ?? []) {
    // The topology also groups null-parent roots under a reserved key.
    if (bone.parent !== link) continue;
    const length: number = AutoMovieEngineVector3.length(bone.rest.translation);
    if (length > longest) {
      longest = length;
      child = bone.bone;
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
  const hit: IAutoMovieMotionHumanColliders.IHit | undefined =
    HumanColliders.cast(
      body,
      only,
      AutoMovieEngineVector3.add(
        point,
        AutoMovieEngineVector3.scale(out, OUTSIDE),
      ),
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
  const hit: IAutoMovieMotionHumanColliders.IHit | undefined =
    HumanColliders.cast(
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
