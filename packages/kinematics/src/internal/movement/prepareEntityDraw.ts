import {
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerEntityDraw as Draw,
  IAutoMovieAffordance,
  IAutoMovieAngleRange,
  IAutoMovieArticulatedRig,
  IAutoMovieConstraintError,
  IAutoMovieEntity,
  IAutoMovieErrorRange,
  IAutoMovieJointSpherical,
  IAutoMovieModel,
  IAutoMovieMotionEntityPlan,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieSite,
  IAutoMovieTransform,
} from "@automovie/interface";

import { constraintResult } from "../rig/constraintResult";

const origin: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const identityTransform: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

const ANGLE_ROUNDOFF: number = 360 * Number.EPSILON;
const COMPATIBLE_POSITION_TOLERANCE: number = 1e-6;
const COMPATIBLE_ROTATION_TOLERANCE: number = 1e-6;
const IMMOBILE: IAutoMovieAngleRange = { min: 0, max: 0 };

export function prepareEntityDraw<Link extends string>(
  model: IAutoMovieModel,
  plan: IAutoMovieMotionEntityPlan<Link>,
): IAutoMovieResult<Draw.IReader, IAutoMovieConstraintError, null> {
  const preparedPlan = constraintResult("$input.model", () => {
    const planEntity = plan.entity;
    const links = new Map(
      planEntity.rig.bones.map((bone) => [bone.bone, bone]),
    );
    const binding = K.prepareArticulatedRigBinding(planEntity.rig);
    const rigReader = K.prepareArticulatedRigReader(binding);
    const demand = rigReader.demand();
    const restRead = demand.read([], identityTransform, [], []);
    return { planEntity, links, binding, demand, restRead };
  });
  if (!preparedPlan.success) return preparedPlan;
  const { planEntity, links, binding, demand, restRead } = preparedPlan.value;
  if (!restRead.success) return restRead;

  const planRestLinks = {} as Record<Link, IAutoMovieRigidTransform>;
  binding.bones.forEach((link: Link, at: number): void => {
    const frame = restRead.value[at];
    if (frame !== undefined)
      planRestLinks[link] = {
        position: frame.translation,
        rotation: frame.rotation,
      };
  });

  const modelAffordances: readonly IAutoMovieAffordance[] =
    model.affordances ?? [];
  const existingSiteIds = new Set(planEntity.sites.map((site) => site.id));
  const missingAffordances = modelAffordances.filter(
    (affordance) => !existingSiteIds.has(affordance.id),
  );
  const needBodies = planEntity.bodies.length === 0;
  let bodies = planEntity.bodies;
  const boundExtraSites: IAutoMovieSite<Link>[] = [];

  if (needBodies || missingAffordances.length > 0) {
    const modelBuild = constraintResult("$input.model", () => {
      const modelEntity = K.entityFromModel(model);
      return { modelEntity };
    });
    if (!modelBuild.success) return modelBuild;
    const { modelEntity } = modelBuild.value;

    if (needBodies) {
      bodies = modelEntity.bodies.flatMap(({ link, parts, shapes }) => {
        const bone = links.get(link as Link);
        return bone ? [{ link: bone.bone, parts, shapes, body: null }] : [];
      });
    }

    if (missingAffordances.length > 0) {
      const modelLinks = new Map(
        modelEntity.rig.bones.map((bone) => [bone.bone, bone]),
      );
      const modelMoving = movingIn(modelLinks);
      const modelSiteMap = new Map(
        modelEntity.sites.map((site) => [site.id, site]),
      );
      const carriedMissing = missingAffordances.filter((affordance) => {
        const modelSite = modelSiteMap.get(affordance.id);
        return (
          affordance.rides !== undefined ||
          (modelSite !== undefined && modelMoving(modelSite.link))
        );
      });
      if (carriedMissing.length > 0) {
        const modelRestBuild = constraintResult("$input.model", () =>
          K.prepareEntity(modelEntity).pose({
            root: origin,
            links: {},
            travels: {},
          }).links,
        );
        if (!modelRestBuild.success) return modelRestBuild;
        const modelRestLinks = modelRestBuild.value;
        for (const affordance of carriedMissing) {
          const modelSite = modelSiteMap.get(affordance.id);
          if (modelSite === undefined) {
            return failConstraint(
              `$input.model.affordances[${JSON.stringify(affordance.id)}]`,
              affordance.id,
              "type",
              `Carried site ${affordance.id} has no carrier link on the model`,
              "Declare a matching carrier link on the model and motion rig.",
            );
          }
          const carrier = links.get(modelSite.link as Link);
          if (carrier === undefined) {
            return failConstraint(
              `$input.model.affordances[${JSON.stringify(affordance.id)}]`,
              affordance.id,
              "type",
              `Carried site ${affordance.id} rides link ${modelSite.link}, which the motion rig omits`,
              "Include the carrier link on the motion rig or bind the site explicitly.",
            );
          }
          const planFrame = planRestLinks[carrier.bone];
          const modelFrame = modelRestLinks[modelSite.link];
          const compatible =
            planFrame !== undefined &&
            modelFrame !== undefined &&
            V.distance(planFrame.position, modelFrame.position) <=
              COMPATIBLE_POSITION_TOLERANCE &&
            Math.abs(Q.dot(planFrame.rotation, modelFrame.rotation)) >=
              1 - COMPATIBLE_ROTATION_TOLERANCE;
          if (!compatible) {
            return failConstraint(
              `$input.model.affordances[${JSON.stringify(affordance.id)}]`,
              affordance.id,
              "type",
              `Carried site ${affordance.id} link ${modelSite.link} rest frame disagrees with the model's link frame`,
              "Align the motion rig's carrier rest frame with the model or bind the site explicitly.",
            );
          }
          boundExtraSites.push({
            id: modelSite.id,
            link: carrier.bone,
            affordance: modelSite.affordance,
          });
        }
      }
    }
  }

  const entity: IAutoMovieEntity<Link> =
    bodies === planEntity.bodies && boundExtraSites.length === 0
      ? planEntity
      : {
          ...planEntity,
          bodies,
          sites:
            boundExtraSites.length === 0
              ? planEntity.sites
              : [...planEntity.sites, ...boundExtraSites],
        };

  return constraintResult("$input.model", (): Draw.IReader => {
    const placed = K.preparePlacedEntity(entity);
    const project = K.prepareEntityDrawFromLinks(model, entity, planRestLinks);
    const moving = movingIn(links);
    const parts = new Set(model.parts.map((part) => part.id));
    const linkParts = entity.bodies.flatMap(({ parts }) => parts);
    for (const id of linkParts)
      if (!parts.has(id)) throw new RangeError("Missing model part " + id);
    const active = new Set(
      entity.bodies.flatMap((body) => (moving(body.link) ? body.parts : [])),
    );
    const drivenParts = model.parts
      .filter(({ id }) => active.has(id))
      .map(({ id }) => id);

    const sheet = entity.rig.bones;
    const sphericalReaders = binding.sheet.map((index) => {
      const bone = sheet[index]!;
      return bone.joint.type === "spherical"
        ? prepareSphericalReader(bone.bone, bone.joint)
        : undefined;
    });
    const scalarLink = binding.sheet.map((index) => {
      const type = sheet[index]!.joint.type;
      return type !== "fixed" && type !== "spherical";
    });
    const placedSiteById = new Map(
      placed.sites.map((site) => [site.id, site]),
    );
    const siteReaders = modelAffordances.map((site) => {
      const bound = placedSiteById.get(site.id);
      if (bound === undefined) {
        return (): IAutoMovieAffordance => site;
      }
      return (
        world: readonly (IAutoMovieTransform | undefined)[],
      ): IAutoMovieAffordance => {
        const carrier = world[bound.at]!;
        const frame = bound.compose({
          position: carrier.translation,
          rotation: carrier.rotation,
        });
        return {
          ...site,
          frame: {
            translation: frame.position,
            rotation: frame.rotation,
            scale: site.frame.scale,
          },
        };
      };
    });

    return {
      start: plan.start,
      end: plan.end,
      instants: plan.instants,
      linkParts,
      drivenParts,
      read(filmSecond) {
        let pose: ReturnType<IAutoMovieMotionEntityPlan<Link>["pose"]>;
        try {
          pose = plan.pose(filmSecond);
        } catch (error) {
          return failConstraint(
            "$input.filmSecond",
            filmSecond,
            "type",
            error instanceof Error ? error.message : String(error),
            "Provide a film second accepted by the entity motion plan.",
          );
        }
        const angles: (IAutoMovieResolvedJointAngles | undefined)[] = [];
        for (const [link, rotation] of Object.entries(pose.links) as [
          Link,
          IAutoMovieQuaternion | undefined,
        ][]) {
          if (rotation === undefined) continue;
          const at = binding.places.get(link) ?? -1;
          const readAngle = sphericalReaders[at];
          if (readAngle === undefined) {
            return failConstraint(
              `$input.links[${JSON.stringify(link)}]`,
              rotation,
              "type",
              `No spherical link ${link} to rotate`,
              "Drive only spherical links declared on the entity rig.",
            );
          }
          const decoded = readAngle(rotation);
          if (!decoded.success) return decoded;
          angles[at] = decoded.value;
        }
        const travels: (number | undefined)[] = [];
        const order: number[] = [];
        for (const [link, value] of Object.entries(pose.travels) as [
          Link,
          number | undefined,
        ][]) {
          if (value === undefined) continue;
          const at = binding.places.get(link) ?? -1;
          if (at < 0 || scalarLink[at] !== true) {
            return failConstraint(
              `$input.travels[${JSON.stringify(link)}]`,
              value,
              "type",
              `No one-axis articulated bone ${link}`,
              "Drive only one-axis articulated links declared on the entity rig.",
            );
          }
          travels[at] = value;
          order.push(at);
        }
        let posed: ReturnType<typeof demand.read>;
        try {
          posed = demand.read(angles, identityTransform, travels, order);
        } catch (error) {
          return failConstraint(
            "$input.links",
            pose.links,
            "range",
            error instanceof Error ? error.message : String(error),
            "Set each joint within its declared range.",
          );
        }
        if (!posed.success) return posed;
        const localLinks = {} as Record<Link, IAutoMovieRigidTransform>;
        binding.bones.forEach((link: Link, at: number): void => {
          const frame = posed.value[at];
          if (frame !== undefined)
            localLinks[link] = {
              position: frame.translation,
              rotation: frame.rotation,
            };
        });
        return {
          success: true,
          value: {
            root: pose.root,
            parts: project(localLinks).parts,
            affordances: siteReaders.map((readSite) => readSite(posed.value)),
          },
        };
      },
    };
  });
}

function movingIn<Name extends string>(
  boneMap: ReadonlyMap<Name, IAutoMovieArticulatedRig.IBone<Name>>,
): (id: Name) => boolean {
  const driven = new Map<Name, boolean>();
  function moves(id: Name): boolean {
    const previous = driven.get(id);
    if (previous !== undefined) return previous;
    const bone = boneMap.get(id)!;
    const active =
      bone.joint.type !== "fixed" ||
      (bone.parent !== null && moves(bone.parent));
    driven.set(id, active);
    return active;
  }
  return moves;
}

function settleEndpoint(
  range: IAutoMovieAngleRange | null | undefined,
): (angle: number) => number {
  if (range === undefined) return (angle: number): number => angle;
  const minimum: number = range?.min ?? 0;
  const maximum: number = range?.max ?? 0;
  return (angle: number): number => {
    if (angle < minimum && minimum - angle <= ANGLE_ROUNDOFF) return minimum;
    if (angle > maximum && angle - maximum <= ANGLE_ROUNDOFF) return maximum;
    return angle;
  };
}

function failConstraint(
  path: string,
  value: unknown,
  kind: IAutoMovieConstraintError["kind"],
  reason: string,
  fix: string,
  feasible?: IAutoMovieErrorRange,
): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "constraint",
        kind,
        severity: "error",
        path,
        value,
        reason,
        fix,
        expected: fix,
        ...(feasible === undefined ? {} : { feasible }),
      },
    ],
  };
}

function prepareSphericalReader(
  bone: string,
  joint: IAutoMovieJointSpherical,
): (
  rotation: IAutoMovieQuaternion,
) =>
  | { readonly success: true; readonly value: IAutoMovieResolvedJointAngles }
  | IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
  const decompose = K.prepareDecomposeJointRotation(joint.axes);
  const constraint =
    joint.limit.type === "clinical" ? joint.limit.constraint : undefined;
  const locked = joint.locked ?? [];
  const flexion = settleEndpoint(
    locked.includes("flexion") ? null : constraint?.flexion,
  );
  const abduction = settleEndpoint(
    locked.includes("abduction") ? null : constraint?.abduction,
  );
  const twist = settleEndpoint(
    locked.includes("twist") ? null : constraint?.twist,
  );
  const linkPath = `$input.links[${JSON.stringify(bone)}]`;
  return (rotation: IAutoMovieQuaternion) => {
    const raw = decompose(rotation);
    const angles: IAutoMovieResolvedJointAngles = {
      flexion: flexion(raw.flexion),
      abduction: abduction(raw.abduction),
      twist: twist(raw.twist),
    };
    for (const axis of locked) {
      if (angles[axis] !== 0) {
        return failConstraint(
          `${linkPath}.${axis}`,
          angles[axis],
          "range",
          `Articulated ${bone}.${axis} is locked`,
          "Keep the locked joint axis at 0 degrees.",
          { kind: "range", minimum: 0, maximum: 0, unit: "degrees" },
        );
      }
    }
    if (constraint !== undefined) {
      for (const axis of ["flexion", "abduction", "twist"] as const) {
        const value = angles[axis];
        const allowed = constraint[axis] ?? IMMOBILE;
        if (value < allowed.min || value > allowed.max) {
          return failConstraint(
            `${linkPath}.${axis}`,
            value,
            "range",
            `Articulated ${bone}.${axis} ${value} violates its declared range [${allowed.min}, ${allowed.max}]`,
            "Set the joint within its declared range.",
            {
              kind: "range",
              minimum: allowed.min,
              maximum: allowed.max,
              unit: "degrees",
            },
          );
        }
      }
    }
    return { success: true, value: angles };
  };
}
