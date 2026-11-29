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
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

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
  function bone(
    film: number,
    name: AutoMovieHumanoidBone,
  ): IAutoMovieResolvedBone {
    return poseBones(
      context.body,
      resolveHumanPosture(context.body, posture(film)),
      undefined,
      new Set([name]),
    ).get(name)!;
  }
  return {
    entity: context.subject,
    root: (film: number): IAutoMovieRigidTransform => rooted(posture(film)),
    link: (link: string, film: number): IAutoMovieRigidTransform =>
      placed(bone(film, link as AutoMovieHumanoidBone)),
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
  if (performer !== undefined) {
    function bone(
      film: number,
      name: AutoMovieHumanoidBone,
    ): IAutoMovieResolvedBone {
      return performer!.bones(film, new Set([name])).get(name)!;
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
 * A posture's root frame: its root, turned by its yaw, pitch and roll.
 */
function rooted(
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieRigidTransform {
  return { position: posture.root, rotation: humanPostureHeading(posture) };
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
