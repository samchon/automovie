import { AutoMovieGeometryKinematicsOperations as K } from "@automovie/geometry";
import type {
  IAutoMovieCompilerEntityDraw as Draw,
  IAutoMovieConstraintError,
  IAutoMovieEntity,
  IAutoMovieModel,
  IAutoMovieMotionEntityPlan,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { constraintResult } from "../rig/constraintResult";

const origin: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

export function prepareEntityDraw<Link extends string>(
  model: IAutoMovieModel,
  plan: IAutoMovieMotionEntityPlan<Link>,
): IAutoMovieResult<Draw.IReader, IAutoMovieConstraintError, null> {
  return constraintResult("$input.model", (): Draw.IReader => {
    const links = new Map(plan.entity.rig.bones.map((bone) => [bone.bone, bone]));
    // A motion-only rig can omit geometry. Bind only carriers present
    // on that rig, leaving every other model part at rest.
    const entity: IAutoMovieEntity<Link> = plan.entity.bodies.length ? plan.entity : {
      ...plan.entity,
      bodies: K.entityFromModel(model).bodies.flatMap(({ link, parts, shapes }) => {
        const bone = links.get(link as Link);
        return bone ? [{ link: bone.bone, parts, shapes, body: null }] : [];
      }),
    };
    const prepared = K.prepareEntity(entity);
    const rest = prepared.pose({ root: origin, links: {}, travels: {} });
    const project = K.prepareEntityDrawFromLinks(model, entity, rest.links);
    const driven = new Map<Link, boolean>();
    function moving(id: Link): boolean {
      const previous = driven.get(id);
      if (previous !== undefined) return previous;
      const bone = links.get(id)!;
      const moves = bone.parent !== null && (bone.joint.type !== "fixed" || moving(bone.parent));
      driven.set(id, moves);
      return moves;
    }
    const parts = new Set(model.parts.map((part) => part.id));
    const linkParts = entity.bodies.flatMap(({ parts }) => parts);
    for (const id of linkParts)
      if (!parts.has(id)) throw new RangeError("Missing model part " + id);
    const active = new Set(entity.bodies.flatMap((body) => moving(body.link) ? body.parts : []));
    const drivenParts = model.parts.filter(({ id }) => active.has(id)).map(({ id }) => id);
    const sites = model.affordances ?? [];
    return {
      start: plan.start, end: plan.end, instants: plan.instants, linkParts, drivenParts,
      read(filmSecond) {
        return constraintResult("$input.filmSecond", (): Draw.ISample => {
          if (!(Math.abs(filmSecond) <= Number.MAX_VALUE)) throw new RangeError("Expected finite film seconds");
          const pose = plan.pose(filmSecond);
          const local = prepared.pose({ root: origin, links: pose.links, travels: pose.travels });
          return {
            root: pose.root,
            parts: project(local.links).parts,
            affordances: sites.map((site) => {
              if (!Object.hasOwn(local.sites, site.id)) return site;
              const frame = local.sites[site.id]!;
              return { ...site, frame: {
                translation: frame.position, rotation: frame.rotation, scale: site.frame.scale,
              } };
            }),
          };
        });
      },
    };
  });
}
