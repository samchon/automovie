import {
  AutoMovieEngineBoneIndex,
  type AutoMovieEngineMotionFrame,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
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
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanColliderPlacement } from "../../posture/internal/prepareHumanColliderPlacement";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import type { IHumanColliderPlacementPlaced } from "../../posture/internal/IHumanColliderPlacementPlaced";
import { prepareHumanCollidersCast } from "../../posture/internal/prepareHumanCollidersCast";
import { prepareFirstHumanBinding } from "./prepareFirstHumanBinding";
import { preparePointHumanLink } from "./preparePointHumanLink";
import { prepareReadHumanCarrier } from "./prepareReadHumanCarrier";

/*
 * The entities an action context sees, as the engine's frame reader takes them
 * (`IAutoMovieMotionEntityReader.IScope`): the acting performer, read on its
 * own posture so far, and every other performer and prop through the context's
 * readers. Reads take film seconds, as every entity reader does.
 *
 * The acting performer's posture at an action second is the `before` reader's,
 * else the carrier's for an overlay, else the entry posture held still. Its
 * frame leaves can take the posture reader from the timed input. The carrier
 * supplies its root sample when it carries the actor's posture. Other rates
 * are differentiated centrally by the engine.
 * Parameter context: The occurrence's context.
 * Returns: The scope on a posture so far.
 */
export function prepareHumanFrameScope(
  context: IAutoMovieMotionHumanActionContext,
  delay: HumanFrameDelay = 0,
): (before?: HumanFrameBefore) => HumanFrameScope {
  return (before?: HumanFrameBefore): HumanFrameScope => {
    const actor: () => HumanFrameEntityReader =
      prepareFirstHumanBinding(() => acting(context, before));
    return {
      actor: context.subject,
      reader: (entity: string): HumanFrameEntityReader =>
        entity === context.subject ? actor() : other(context, entity, delay),
    };
  };
}

/* A reaction delay fixed for the reader or chosen by the film second. */
export type HumanFrameDelay = number | ((film: number) => number);

/* The posture before the frame's action, on action seconds. */
export type HumanPostureAt = (t: number) => IAutoMovieMotionHumanPosture;

/* Bind a posture reader now, take it from each read, or use the carrier. */
export type HumanFrameBefore = HumanPostureAt | "live";

type HumanFrameScope = AutoMovieEngineMotionFrame.IScope<HumanPostureAt>;
type HumanFrameEntityReader = AutoMovieEngineMotionFrame.IReader<HumanPostureAt>;

/* Select the posture on the action clock without binding a live input. */
export function prepareHumanFramePosture(
  context: IAutoMovieMotionHumanActionContext,
  before: HumanFrameBefore | undefined,
): (t: number, input?: HumanPostureAt) => IAutoMovieMotionHumanPosture {
  if (before === "live")
    return (t: number, input?: HumanPostureAt): IAutoMovieMotionHumanPosture =>
      input!(t);
  return before ?? prepareReadHumanCarrier(context);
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
   * A posture's posed bones on a body: the whole body when `requested` is
   * absent, else the requested bones resolved exactly (`resolveHumanPosture`; a
   * world limb goal no requested bone depends on may stay unfitted).
   * Parameter body: The body.
   * Parameter requested: The bones a read needs; the whole body when absent.
   * Returns: The reader of a posture, never mutated after it is read: the
   * posed bones.
   */
  export function preparePosed(
    body: IAutoMovieMotionHumanBody,
    requested?: readonly AutoMovieHumanoidBone[],
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones {
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body, requested);
    const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      requested,
    );
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones =>
      posed(resolve(posture).pose);
  }

  /*
   * A link's frame on a posture.
   * Parameter body: The body.
   * Parameter link: The link.
   * Returns: The reader of a posture: the link's world frame.
   */
  export function prepareLink(
    body: IAutoMovieMotionHumanBody,
    link: AutoMovieHumanoidBone,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
    const bone: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBone =
      prepareBone(body, link);
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform =>
      placed(bone(posture));
  }

  /*
   * A surface site's frame on a posture.
   * Parameter body: The body.
   * Parameter site: A region or a socket of the body.
   * Returns: The reader of a posture: the site's world frame.
   * When the body has no region or socket of that name.
   */
  export function prepareSite(
    body: IAutoMovieMotionHumanBody,
    site: string,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
    const frame: IAutoMovieHumanoidSurfaces.IFrame = surface(body, site);
    const bone: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBone =
      prepareBone(body, frame.bone);
    const placedOn: (bone: IAutoMovieResolvedBone) => IAutoMovieRigidTransform =
      prepareSurfaced(frame);
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform =>
      placedOn(bone(posture));
  }

  /*
   * A body region's or socket's surface frame by name.
   * Parameter body: The body.
   * Parameter site: The region or the socket.
   * Returns: Its surface frame.
   * When the body has no region or socket of that name.
   */
  export function surface(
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
   * A surface frame on its posed bone: origin at the surface point, +Y its
   * outward normal, +X the bone's +X (or, for a socket, its forward) made
   * orthogonal to the normal; the bone's +Z where +X lies along the normal.
   * Parameter surface: The surface frame.
   * Returns: The reader of its posed bone: the world frame.
   */
  export function prepareSurfaced(
    surface: IAutoMovieHumanoidSurfaces.IFrame,
  ): (bone: IAutoMovieResolvedBone) => IAutoMovieRigidTransform {
    const forward: IAutoMovieVector3 = surface.forward ?? { x: 1, y: 0, z: 0 };
    return (bone: IAutoMovieResolvedBone): IAutoMovieRigidTransform => {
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
      const first: IAutoMovieVector3 = across(forward);
      const x: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.length(first) < 1e-6
          ? across({ x: 0, y: 0, z: 1 })
          : first,
      );
      const z: IAutoMovieVector3 = AutoMovieEngineVector3.cross(x, y);
      const columns: number[] = [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z];
      const out: number[] = [0, 0, 0, 1];
      AutoMovieEngineSweepRotation.fromBasis(columns, 0, 3, 6, out, 0);
      return {
        position,
        rotation: { x: out[0]!, y: out[1]!, z: out[2]!, w: out[3]! },
      };
    };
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
   * Parameter props: The performer (the acting one when absent), the posture so
   * far, the delay and the bones left out.
   * Returns: The reader of an action second: the placed solids.
   * When the subject is no performer of the context.
   */
  export function prepareColliders(
    context: IAutoMovieMotionHumanActionContext,
    props: {
      entity?: string;
      before?: (t: number) => IAutoMovieMotionHumanPosture;
      delay?: number;
      without?: readonly AutoMovieHumanoidBone[];
    },
  ): (t: number) => IAutoMovieCurlChainUntilContact.ICollider[] {
    const { body, bones } = preparePlacedBody(context, props);
    const place: ReturnType<typeof prepareHumanColliderPlacement> =
      prepareHumanColliderPlacement(body);
    return (t: number): IAutoMovieCurlChainUntilContact.ICollider[] =>
      place(bones(t))
        .filter(
          (part: IHumanColliderPlacementPlaced): boolean =>
            props.without?.includes(part.bone) !== true,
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
   * placed as `prepareColliders` places them, testing only the colliders of the
   * named links when `links` is given (`humanCollidersCast`).
   * Parameter context: The occurrence's context.
   * Parameter props: The performer, the posture so far, the delay, the ray's
   * reach and the links.
   * Returns: The reader of an action second and a ray: the hit, or none when
   * the ray passes the body within its reach.
   * When the subject is no performer of the context.
   */
  export function prepareCast(
    context: IAutoMovieMotionHumanActionContext,
    props: {
      entity?: string;
      before?: (t: number) => IAutoMovieMotionHumanPosture;
      delay?: number;
      reach: number;
      links?: readonly AutoMovieHumanoidBone[];
    },
  ): (
    t: number,
    from: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanColliders.IHit | undefined {
    const { body, bones } = preparePlacedBody(context, props);
    const tested: (bones: IAutoMovieResolvedBones) => IAutoMovieResolvedBones =
      props.links === undefined
        ? (bones: IAutoMovieResolvedBones): IAutoMovieResolvedBones => bones
        : prepareOnly(
            props.links.map(
              (link: AutoMovieHumanoidBone): number =>
                AutoMovieEngineBoneIndex[link],
            ),
          );
    const cast: ReturnType<typeof prepareHumanCollidersCast> =
      prepareHumanCollidersCast(body);
    return (
      t: number,
      from: IAutoMovieVector3,
      direction: IAutoMovieVector3,
    ): IAutoMovieMotionHumanColliders.IHit | undefined =>
      cast(tested(bones(t)))(from, direction, props.reach);
  }

  /*
   * The posed bones of the given indices alone.
   * Parameter indices: The bones' indices.
   * Returns: The reader of the posed bones.
   */
  export function prepareOnly(
    indices: readonly number[],
  ): (bones: IAutoMovieResolvedBones) => IAutoMovieResolvedBones {
    return (bones: IAutoMovieResolvedBones): IAutoMovieResolvedBones => {
      const only: (IAutoMovieResolvedBone | undefined)[] = [];
      for (const index of indices) only[index] = bones[index];
      return only;
    };
  }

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
    delay: HumanFrameDelay = 0,
  ): IAutoMovieMotionEntityReader {
    function earlier(t: number): number {
      return t - (typeof delay === "number" ? delay : delay(t));
    }
    function boneAt(
      name: AutoMovieHumanoidBone,
    ): (t: number) => IAutoMovieResolvedBone {
      const requested: readonly AutoMovieHumanoidBone[] = [name];
      const index: number = AutoMovieEngineBoneIndex[name];
      const bones: (t: number) => IAutoMovieResolvedBones =
        performer.prepareBones(requested);
      return (t: number): IAutoMovieResolvedBone =>
        bones(earlier(t))[index]!;
    }
    const about: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    return {
      entity,
      root: (t: number): IAutoMovieRigidTransform => {
        const root: IAutoMovieMotionHumanActionContext.IRoot =
          performer.root(earlier(t));
        return { position: root.position, rotation: about(root.yaw) };
      },
      link: (link: string): ((t: number) => IAutoMovieRigidTransform) => {
        const bone: (t: number) => IAutoMovieResolvedBone = boneAt(
          link as AutoMovieHumanoidBone,
        );
        return (t: number): IAutoMovieRigidTransform => placed(bone(t));
      },
      segment: (
        link: string,
        share: number,
        face: IAutoMovieMotionFrameTargetSegment["face"],
      ): ((t: number) => IAutoMovieRigidTransform) => {
        const point: IAutoMovieRigidTransform = preparePointHumanLink(
          performer.body,
          link as AutoMovieHumanoidBone,
        )(share, face);
        const bone: (t: number) => IAutoMovieResolvedBone = boneAt(
          link as AutoMovieHumanoidBone,
        );
        return (t: number): IAutoMovieRigidTransform =>
          AutoMovieEngineRigidTransform.prepareCompose(placed(bone(t)))(point);
      },
      site: (site: string): ((t: number) => IAutoMovieRigidTransform) => {
        const frame: IAutoMovieHumanoidSurfaces.IFrame = surface(
          performer.body,
          site,
        );
        const surfaced: (
          bone: IAutoMovieResolvedBone,
        ) => IAutoMovieRigidTransform = prepareSurfaced(frame);
        const bone: (t: number) => IAutoMovieResolvedBone = boneAt(
          frame.bone,
        );
        return (t: number): IAutoMovieRigidTransform => surfaced(bone(t));
      },
      rate: (): (() => null) => (): null => null,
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
function preparePlacedBody(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    entity?: string;
    before?: (t: number) => IAutoMovieMotionHumanPosture;
    delay?: number;
    links?: readonly AutoMovieHumanoidBone[];
  },
): {
  body: IAutoMovieMotionHumanBody;
  bones: (t: number) => IAutoMovieResolvedBones;
} {
  const entity: string = props.entity ?? context.subject;
  if (entity === context.subject) {
    const posture: (t: number) => IAutoMovieMotionHumanPosture =
      props.before ?? prepareReadHumanCarrier(context);
    // Only the links a read tests are resolved exactly, as the acting reader
    // resolves them.
    const posed: (
      posture: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieResolvedBones = humanFrameScope.preparePosed(
      context.body,
      props.links,
    );
    return {
      body: context.body,
      bones: (t: number): IAutoMovieResolvedBones => posed(posture(t)),
    };
  }
  const reader: IAutoMovieMotionHumanPerformerReader | undefined = performerOf(
    context,
    entity,
  );
  if (reader === undefined)
    throw new Error(`The context has no performer ${entity} to place`);
  const offset: number = context.offset;
  const delay: number = props.delay ?? 0;
  const bones: (t: number) => IAutoMovieResolvedBones = reader.prepareBones();
  return {
    body: reader.body,
    bones: (t: number): IAutoMovieResolvedBones =>
      bones(offset + t - delay),
  };
}

/*
 * A bone on a posture, resolved exactly.
 */
function prepareBone(
  body: IAutoMovieMotionHumanBody,
  name: AutoMovieHumanoidBone,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBone {
  const posed: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieResolvedBones = humanFrameScope.preparePosed(body, [name]);
  const index: number = AutoMovieEngineBoneIndex[name];
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBone =>
    posed(posture)[index]!;
}

/*
 * The acting performer's reader on its posture so far: the `before` reader's,
 * else the carrier's for an overlay, else the entry posture held still.
 */
function acting(
  context: IAutoMovieMotionHumanActionContext,
  before: HumanFrameBefore | undefined,
): HumanFrameEntityReader {
  const body: IAutoMovieMotionHumanBody = context.body;
  const offset: number = context.offset;
  const carrier: IAutoMovieMotionHumanActionContext.ICarrier | undefined =
    before === undefined ? context.carrier : undefined;
  const read = prepareHumanFramePosture(context, before);
  const rests: boolean = before === undefined && carrier === undefined;
  function posture(
    film: number,
    input?: HumanPostureAt,
  ): IAutoMovieMotionHumanPosture {
    return read(film - offset, input);
  }
  return {
    entity: context.subject,
    root: (film: number, input?: HumanPostureAt): IAutoMovieRigidTransform =>
      humanFrameScope.root(posture(film, input)),
    link: (link: string): ReturnType<HumanFrameEntityReader["link"]> => {
      const read: (
        posture: IAutoMovieMotionHumanPosture,
      ) => IAutoMovieRigidTransform = humanFrameScope.prepareLink(
        body,
        link as AutoMovieHumanoidBone,
      );
      return (film: number, input?: HumanPostureAt): IAutoMovieRigidTransform =>
        read(posture(film, input));
    },
    segment: (
      link: string,
      share: number,
      face: IAutoMovieMotionFrameTargetSegment["face"],
    ): ReturnType<HumanFrameEntityReader["segment"]> => {
      const read: (
        posture: IAutoMovieMotionHumanPosture,
      ) => IAutoMovieRigidTransform = humanFrameScope.prepareLink(
        body,
        link as AutoMovieHumanoidBone,
      );
      const point: IAutoMovieRigidTransform = preparePointHumanLink(
        body,
        link as AutoMovieHumanoidBone,
      )(share, face);
      return (film: number, input?: HumanPostureAt): IAutoMovieRigidTransform =>
        AutoMovieEngineRigidTransform.prepareCompose(
          read(posture(film, input)),
        )(point);
    },
    site: (site: string): ReturnType<HumanFrameEntityReader["site"]> => {
      const read: (
        posture: IAutoMovieMotionHumanPosture,
      ) => IAutoMovieRigidTransform = humanFrameScope.prepareSite(body, site);
      return (film: number, input?: HumanPostureAt): IAutoMovieRigidTransform =>
        read(posture(film, input));
    },
    rate: (
      target: IAutoMovieMotionEntityReader.ITarget,
    ): ReturnType<HumanFrameEntityReader["rate"]> =>
      target.type === "root" && carrier !== undefined
        ? (film: number): IAutoMovieMotionFrameSample =>
            carrier.frame(film - offset)
        : (): null => null,
    cycle: (): undefined => undefined,
    instant: (): undefined => undefined,
    claims: (): [] => [],
    restsThrough: (): boolean => rests,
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
  delay: HumanFrameDelay,
): IAutoMovieMotionEntityReader {
  const performer: IAutoMovieMotionHumanPerformerReader | undefined =
    performerOf(context, entity);
  if (performer !== undefined)
    return humanFrameScope.performer(entity, performer, delay);
  const prop: IAutoMovieMotionHumanPropReader = context.prop(entity);
  return {
    entity,
    root: (t: number): IAutoMovieRigidTransform => prop.frame(t),
    link: (link: string): never => {
      throw new Error(`The prop ${entity} has no rig link ${link} to read`);
    },
    site: (site: string): ((t: number) => IAutoMovieRigidTransform) => {
      const own: ((t: number) => IAutoMovieRigidTransform) | undefined =
        prop.prepareSite?.(site);
      if (own !== undefined)
        return (t: number): IAutoMovieRigidTransform => own(t);
      // A prop placed without a site reader is rigid: its declared
      // affordance's frame rides its displayed frame.
      const declared: IAutoMovieAffordance | undefined =
        prop.prop.affordances?.find(
          (a: IAutoMovieAffordance): boolean => a.id === site,
        );
      if (declared === undefined) {
        const point: IAutoMovieVector3 | undefined = prop.prop.points[site]?.point;
        if (point === undefined)
          throw new Error(`The prop ${entity} reads no site ${site}`);
        return (t: number): IAutoMovieRigidTransform => {
          const frame: IAutoMovieRigidTransform = prop.frame(t);
          return {
            position: AutoMovieEngineRigidTransform.preparePoint(frame)(point),
            rotation: AutoMovieEngineQuaternion.normalize(frame.rotation),
          };
        };
      }
      return (t: number): IAutoMovieRigidTransform => {
        const frame: IAutoMovieRigidTransform = prop.frame(t);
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
      };
    },
    segment: (link: string): never => {
      throw new Error(`The prop ${entity} has no rig link ${link} to read`);
    },
    rate: (): (() => null) => (): null => null,
    cycle: (): undefined => undefined,
    instant: (): undefined => undefined,
    claims: (): [] => [],
    restsThrough: (t: number): boolean => prop.restsThrough?.(t) ?? false,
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
 * A posed bone's world frame.
 */
function placed(bone: IAutoMovieResolvedBone): IAutoMovieRigidTransform {
  return { position: bone.worldPosition, rotation: bone.worldRotation };
}
