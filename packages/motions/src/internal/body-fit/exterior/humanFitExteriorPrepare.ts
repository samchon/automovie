import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { HumanFitExteriorReader } from "./HumanFitExteriorReader";
import type { IHumanFitExteriorClearance } from "./IHumanFitExteriorClearance";
import type { IHumanFitExteriorPair } from "./IHumanFitExteriorPair";

/**
 * Bind the scene geometry once and query candidate pairs at each pose.
 * Parameter obstacles: The fixed world scene shapes, unchanged during the fit.
 * Parameter influence: Positive distance above which a pair has no row, metres.
 * Parameter contacts: Named groups whose closest pair must remain at contact.
 * Parameter clearance: An interior search target for selected ordinary pairs.
 * Returns: The preparation of the moving segments, in the order each placement
 * of them has, to a reader of current influencing pairs from the placement.
 */
export function humanFitExteriorPrepare(
  obstacles: readonly IAutoMovieMotionHumanColliders.IExternal[],
  influence: number,
  contacts?: readonly IAutoMovieMotionHumanBodyFitTypes.IExteriorContact[],
  clearance?: IHumanFitExteriorClearance,
): (
  segments: readonly Pick<
    IAutoMovieMotionHumanColliders.IPlaced,
    "bone" | "shapes"
  >[],
) => HumanFitExteriorReader {
  const scene: IObstacle[] = [];
  for (const segment of obstacles) {
    const pose: IAutoMovieRigidTransform = {
      position: { ...segment.pose.position },
      rotation: { ...segment.pose.rotation },
    };
    for (const shape of segment.shapes)
      scene.push({
        index: scene.length,
        subject: segment.subject,
        part: segment.part,
        pose,
        shape,
        bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(pose),
        solid: AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape)(pose),
      });
  }
  const gjk: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk> =
    AutoMovieEnginePhysics.preparePhysicalShapeGjk(influence);
  scene.sort(
    (a: IObstacle, b: IObstacle): number => a.bounds.min.x - b.bounds.min.x,
  );
  const held: IHeld | undefined =
    contacts === undefined || contacts.length === 0
      ? undefined
      : bindContacts(scene, contacts);

  return (
    segments: readonly Pick<
      IAutoMovieMotionHumanColliders.IPlaced,
      "bone" | "shapes"
    >[],
  ): HumanFitExteriorReader => {
    const moving: IMovingShape[][] = segments.map((segment, s) => {
      const selected: readonly IHeldMember[] =
        held?.members.filter(
          (member: IHeldMember): boolean => member.bone === segment.bone,
        ) ?? [];
      const ordinary: IObstacle[] = scene.filter(
        (obstacle: IObstacle): boolean =>
          selected.every(
            (member: IHeldMember): boolean => member.obstacle !== obstacle,
          ),
      );
      const margin: number | undefined =
        clearance?.bones.includes(segment.bone) === true
          ? clearance.distance
          : undefined;
      return segment.shapes.map(
        (shape: IAutoMoviePhysicalShape, i: number): IMovingShape => ({
          bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape),
          solid: AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape),
          held: selected.map(({ groups, obstacle }: IHeldMember) => ({
            groups,
            measure: prepareMeasurePair(segment.bone, shape, s, i, obstacle),
          })),
          ordinary: ordinary.map((obstacle: IObstacle) => ({
            obstacle,
            measure: prepareMeasurePair(
              segment.bone,
              shape,
              s,
              i,
              obstacle,
              margin,
            ),
          })),
        }),
      );
    });
    return (
      placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    ): IHumanFitExteriorPair[] => {
      const result: IHumanFitExteriorPair[] = [];
      const nearest: (IHumanFitExteriorPair | undefined)[] =
        held === undefined ? [] : new Array(held.groups.length);
      for (const [s, { pose }] of placed.entries())
        for (const {
          bounds: boundsOf,
          solid: solidOf,
          held: selected,
          ordinary,
        } of moving[s]!) {
          for (const { groups, measure } of selected) {
            const pair: IHumanFitExteriorPair = measure(pose);
            for (const group of groups) {
              const previous: IHumanFitExteriorPair | undefined =
                nearest[group];
              if (
                previous === undefined ||
                pair.contact.distance < previous.contact.distance
              )
                nearest[group] = pair;
            }
            if (pair.contact.distance < influence) result.push(pair);
          }
          const bounds: IAutoMoviePhysicalShapeBounds.IResult = boundsOf(pose);
          const close: IMovingPair[] = [];
          for (const other of ordinary) {
            const { min, max }: IObstacle["bounds"] = other.obstacle.bounds;
            if (min.x - bounds.max.x >= influence) break;
            if (
              bounds.min.x - max.x >= influence ||
              min.y - bounds.max.y >= influence ||
              bounds.min.y - max.y >= influence ||
              min.z - bounds.max.z >= influence ||
              bounds.min.z - max.z >= influence
            )
              continue;
            close.push(other);
          }
          if (close.length === 0) continue;

          // A positive GJK query target lets zero-radius cores find a
          // separator. An uncertified bound reaches the signed query.
          const solid: AutoMovieEnginePhysicsGjkTypes.ISolid = solidOf(pose);
          for (const { obstacle, measure } of close) {
            if (gjk(solid, obstacle.solid).lower >= influence) continue;
            const pair: IHumanFitExteriorPair = measure(pose);
            if (pair.contact.distance >= influence) continue;
            result.push(pair);
          }
        }
      if (held !== undefined)
        for (const [group, requested] of held.groups.entries()) {
          const pair: IHumanFitExteriorPair | undefined = nearest[group];
          if (pair === undefined)
            throw new Error(
              `Exterior contact bone ${[...requested.bones].join(", ")} has no posed collider`,
            );
          if (pair.held === true) continue;
          pair.held = true;
          if (pair.contact.distance >= influence) result.push(pair);
        }
      return result;
    };
  };
}

/**
 * Resolve each named part to its actual shapes independently of AABB order.
 */
function bindContacts(
  scene: readonly IObstacle[],
  contacts: readonly IAutoMovieMotionHumanBodyFitTypes.IExteriorContact[],
): IHeld {
  const groups: IHeld["groups"] = [];
  const members: IHeld["members"] = [];
  for (const declared of contacts) {
    const names: AutoMovieHumanoidBone[] = (
      typeof declared.bone === "string" ? [declared.bone] : declared.bone
    ).filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    );
    if (
      groups.some(
        (other: IHeldGroup): boolean =>
          other.subject === declared.subject &&
          other.part === declared.part &&
          other.bones.length === names.length &&
          [...names].every((bone) => other.bones.includes(bone)),
      )
    )
      continue;
    const matching: IObstacle[] = scene.filter(
      (obstacle: IObstacle): boolean =>
        obstacle.subject === declared.subject &&
        obstacle.part === declared.part,
    );
    if (matching.length === 0)
      throw new Error(
        `Exterior contact part ${declared.subject}.${declared.part} has no collider`,
      );
    const group: number = groups.length;
    groups.push({
      subject: declared.subject,
      part: declared.part,
      bones: names,
    });
    for (const bone of names)
      for (const obstacle of matching) {
        const member: IHeldMember | undefined = members.find(
          (known: IHeldMember): boolean =>
            known.bone === bone && known.obstacle === obstacle,
        );
        if (member === undefined)
          members.push({ bone, groups: [group], obstacle });
        else member.groups.push(group);
      }
  }
  return { groups, members };
}

/**
 * Read one exact signed witness for both ordinary and designated pairs.
 */
function prepareMeasurePair(
  bone: AutoMovieHumanoidBone,
  shape: IAutoMoviePhysicalShape,
  s: number,
  i: number,
  obstacle: IObstacle,
  clearance?: number,
): MeasurePair {
  const fixed: Omit<IHumanFitExteriorPair, "contact"> = {
    key: `exterior:${s}:${i}:${obstacle.index}`,
    segment: s,
    bone,
    subject: obstacle.subject,
    part: obstacle.part,
    ...(clearance === undefined ? {} : { clearance }),
  };
  const contact: ReturnType<typeof AutoMovieEnginePhysics.prepareShapePairContact> =
    AutoMovieEnginePhysics.prepareShapePairContact(shape, obstacle.shape);
  return (pose: IAutoMovieRigidTransform): IHumanFitExteriorPair => ({
    ...fixed,
    contact: contact(pose, obstacle.pose),
  });
}

/**
 * One pair's witness at the moving segment's pose.
 */
type MeasurePair = (pose: IAutoMovieRigidTransform) => IHumanFitExteriorPair;

/**
 * An ordinary obstacle of one moving shape.
 */
interface IMovingPair {
  obstacle: IObstacle;
  measure: MeasurePair;
}

/**
 * One moving shape, the contacts it can hold and its ordinary obstacles in the
 * scene's order.
 */
interface IMovingShape {
  bounds: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>;
  solid: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid>;
  held: { groups: readonly number[]; measure: MeasurePair }[];
  ordinary: IMovingPair[];
}

/**
 * A fixed scene shape and the geometry shared by the fit's trial poses.
 */
interface IObstacle {
  /**
   * Stable ordinal of the shape in the supplied scene.
   */
  index: number;

  /**
   * The owning subject in the scene.
   */
  subject: string;

  /**
   * The material part of that subject.
   */
  part: string;

  /**
   * The world frame and its shape.
   */
  pose: IAutoMovieRigidTransform;

  /**
   * The actual physical shape in that frame.
   */
  shape: IAutoMoviePhysicalShape;

  /**
   * World axis bounds for conservative influence filtering.
   */
  bounds: IAutoMoviePhysicalShapeBounds.IResult;

  /**
   * The fixed world core and radius used for GJK.
   */
  solid: AutoMovieEnginePhysicsGjkTypes.ISolid;
}

/**
 * A designated collider, the moving bone that holds it and the groups whose
 * minima it can supply.
 */
interface IHeldMember {
  bone: AutoMovieHumanoidBone;
  groups: number[];
  obstacle: IObstacle;
}

/**
 * One prepared group, irrespective of the order the caller named its bones.
 */
type IHeldGroup = Pick<
  IAutoMovieMotionHumanBodyFitTypes.IExteriorContact,
  "subject" | "part"
> & {
  /**
   * Each of the distinct bones allowed to carry the contact.
   */
  bones: readonly AutoMovieHumanoidBone[];
};

/**
 * Contact declarations, one member a moving bone and a material shape.
 */
interface IHeld {
  groups: IHeldGroup[];
  members: IHeldMember[];
}
