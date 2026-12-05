import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceCoupling,
  IAutoMovieAffordanceTravelRange,
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
  IAutoMovieBone,
  IAutoMovieEffector,
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieJointConstraint,
  IAutoMovieJointCoupling,
  IAutoMovieJointPose,
  IAutoMovieJointRevolute,
  IAutoMovieJointSpherical,
  IAutoMovieLinkBody,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionPose,
  IAutoMovieMotionSlot,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSite,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineDefaultJointAxes } from "../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineHumanoidJointAxes } from "../kinematics/AutoMovieEngineHumanoidJointAxes";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalShapeRay } from "../physics/AutoMovieEnginePhysicalShapeRay";
import { preparePhysicalShapeBounds } from "../internal/physical-bounds/preparePhysicalShapeBounds";
import type { IArticulatedRigBinding } from "../internal/articulated-rig/IArticulatedRigBinding";
import type { IPreparedArticulation } from "../internal/articulated-rig/IPreparedArticulation";
import { prepareArticulatedRigBinding } from "../internal/articulated-rig/prepareArticulatedRigBinding";
import { prepareArticulatedRigReader } from "../internal/articulated-rig/prepareArticulatedRigReader";
import { preparePhysicalShapeDistanceRead } from "../internal/physical-shape/query/preparePhysicalShapeDistanceRead";
import { AutoMovieEngineDefaultHumanoidRom } from "../rom/AutoMovieEngineDefaultHumanoidRom";
import { AutoMovieEngineAffordanceArticulation } from "../validation/AutoMovieEngineAffordanceArticulation";
import { AutoMovieEngineAffordanceValidation } from "../validation/AutoMovieEngineAffordanceValidation";

/**
 * Entities of any kind: admission of their rig, bodies, sites, slots and
 * effectors, their world frames at a pose, and the reader a planned movement
 * offers every law.
 *
 * One forward kinematics serves a person, a horse, a car and a door: each
 * link's frame is its rest composed with its typed joint's motion, couplings
 * resolved first (`AutoMovieEngineKinematics.prepareArticulatedRig`). A site
 * rides its link at its affordance frame, an effector at its contact frame.
 */
export namespace AutoMovieEngineEntity {
  /**
   * Admit an entity and prepare it to pose.
   *
   * Admission checks what the types cannot say: the rig is a connected tree
   * whose joints, limits and couplings are well formed; link bodies, sites and
   * effectors name existing links, each body's link and each site's and
   * effector's id once; every model part rides at most one link; each slot
   * names an existing site once and admits at least one role with a positive
   * integer capacity; each effector's chain runs down parent links to its own
   * link.
   *
   * @returns The prepared entity, independent of later changes to `entity`.
   * @throws {RangeError} For the first admission rule broken, naming it.
   */
  export function prepare<Link extends string, Site extends string>(
    entity: IAutoMovieEntity<Link, Site>,
  ): IAutoMovieEntity.IPrepared<Link, Site> {
    const placed: IPlacedEntity<Link, Site> = preparePlaced(entity);
    const frames: IPlacedFrames<Link> = placed.demand();
    function recorded(
      world: readonly (IAutoMovieRigidTransform | undefined)[],
    ): Record<Link, IAutoMovieRigidTransform> {
      const record: Record<Link, IAutoMovieRigidTransform> = {} as Record<
        Link,
        IAutoMovieRigidTransform
      >;
      placed.links.forEach((link: Link, at: number): void => {
        const frame: IAutoMovieRigidTransform | undefined = world[at];
        if (frame !== undefined) record[link] = frame;
      });
      return record;
    }
    return {
      entity,
      prepareSphericalPath: placed.prepareSphericalPath,
      links: (
        only: readonly Link[],
      ): ((
        pose: IAutoMovieMotionPose<Link>,
      ) => Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>>) => {
        const read: IPlacedFrames<Link> = placed.demand(only);
        return (
          pose: IAutoMovieMotionPose<Link>,
        ): Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>> =>
          recorded(read(pose));
      },
      pose: (
        pose: IAutoMovieMotionPose<Link>,
      ): IAutoMovieEntity.IPosed<Link, Site> => {
        const world: readonly (IAutoMovieRigidTransform | undefined)[] =
          frames(pose);
        const sites: Record<Site, IAutoMovieRigidTransform> = {} as Record<
          Site,
          IAutoMovieRigidTransform
        >;
        for (const site of placed.sites)
          sites[site.id] = site.compose(world[site.at]!);
        const contacts: Record<string, IAutoMovieRigidTransform> = {};
        for (const effector of placed.effectors)
          contacts[effector.id] = effector.compose(world[effector.at]!);
        return { links: recorded(world), sites, effectors: contacts };
      },
    };
  }

  /**
   * Prepare to draw a model at its entity's poses: each part a link body names
   * moves rigidly with that link, and every other part stays where the model
   * has it.
   *
   * A body part's transform becomes `L(pose) · L(rest)⁻¹ · T`, where `L` is its
   * link's frame with the root at the origin, `T` the part's transform in the
   * model (identity when absent) and the rest the pose with every joint at
   * rest; its scale is kept. The pose's `root` is not applied, so the caller
   * places the drawn model, as a ride's sample places its archetype. The rest
   * frames are solved once, here.
   *
   * Use it to show a non-human law's plan, such as `AutoMovieMotionLegged.move`
   * or `AutoMovieMotionVehicle.drive`: the plan gives the pose, this gives the
   * model to render, and the pose's `root` gives where to place it. Only parts
   * listed in the entity's link bodies (`IAutoMovieLinkBody.parts`) move.
   *
   * @example
   *   const prepared = AutoMovieEngineEntity.prepare(entity);
   *   const draw = AutoMovieEngineEntity.prepareDraw(model, prepared);
   *   const pose = plan.pose(t);
   *   const shown = draw(pose);
   *   // place `shown` at pose.root
   *
   * @param model The model the entity was lowered from, at rest.
   * @param prepared The model's entity, prepared.
   * @returns The reader of the pose to draw at, its `root` ignored: a new model,
   *   its parts moved; the input is unchanged.
   * @throws {RangeError} As `prepared.pose` refuses the pose.
   */
  export function prepareDraw<Link extends string, Site extends string>(
    model: IAutoMovieModel,
    prepared: IAutoMovieEntity.IPrepared<Link, Site>,
  ): (pose: IAutoMovieMotionPose<Link>) => IAutoMovieModel {
    const rest: Readonly<Record<Link, IAutoMovieRigidTransform>> =
      prepared.pose({ root: ORIGIN, links: {}, travels: {} }).links;
    const parts: readonly ((
      links: Readonly<Record<Link, IAutoMovieRigidTransform>>,
    ) => IAutoMovieModelPart)[] = model.parts.map(
      (
        part: IAutoMovieModelPart,
      ): ((
        links: Readonly<Record<Link, IAutoMovieRigidTransform>>,
      ) => IAutoMovieModelPart) => {
        const carrier: IAutoMovieLinkBody<Link> | undefined =
          prepared.entity.bodies.find(
            (body: IAutoMovieLinkBody<Link>): boolean =>
              body.parts.includes(part.id),
          );
        if (carrier === undefined) return (): IAutoMovieModelPart => part;
        const link: Link = carrier.link;
        const from: IAutoMovieRigidTransform = rest[link];
        const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
          from.rotation,
        );
        const own: IAutoMovieTransform = part.transform ?? {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        };
        const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          own.translation,
          from.position,
        );
        return (
          links: Readonly<Record<Link, IAutoMovieRigidTransform>>,
        ): IAutoMovieModelPart => {
          const to: IAutoMovieRigidTransform = links[link];
          // The link's motion from rest, applied in the model's frame.
          const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
            to.rotation,
            unturn,
          );
          return {
            ...part,
            transform: {
              translation: AutoMovieEngineVector3.add(
                to.position,
                AutoMovieEngineQuaternion.rotateVector(turn, offset),
              ),
              rotation: AutoMovieEngineQuaternion.multiply(turn, own.rotation),
              scale: { ...own.scale },
            },
          };
        };
      },
    );
    return (pose: IAutoMovieMotionPose<Link>): IAutoMovieModel => {
      const links: Readonly<Record<Link, IAutoMovieRigidTransform>> =
        prepared.pose({
          root: ORIGIN,
          links: pose.links,
          travels: pose.travels,
        }).links;
      return {
        ...model,
        parts: parts.map(
          (
            part: (
              links: Readonly<Record<Link, IAutoMovieRigidTransform>>,
            ) => IAutoMovieModelPart,
          ): IAutoMovieModelPart => part(links),
        ),
      };
    };
  }

  /**
   * Lower a model into an entity: the model's own `entity` when it declares
   * one, otherwise one built from its humanoid `skeleton` and its articulation
   * affordances.
   *
   * A humanoid skeleton becomes spherical joints on its bones, each limited by
   * the bone's own constraint, else the engine's humanoid default, else free,
   * on the bone's axes, else the humanoid table's, else the default basis.
   * Without a skeleton the rig's root is a link named `root` at the model's
   * origin. Each articulation affordance becomes a link of its own id, child of
   * the articulation it `rides` (or the root), resting at its frame:
   *
   * - `hinge`, `knob` and `wheel` a revolute joint about the frame's `+Y`,
   *   `crank` the same, or continuous when it has no `travel`;
   * - `slider` a prismatic joint along `+X`; `button`, `pedal` and `trigger` a
   *   prismatic joint along `-Y`;
   * - The range is `AutoMovieEngineAffordanceValidation.affordanceTravelRange`'s, an open
   *   end infinite, and `follows` becomes the joint's coupling. A `pedal`
   *   riding a `crank` keeps its orientation, as on its spindle: a continuous
   *   link `<pedal>#level` between them turns against the crank (ratio -1). The
   *   parts an articulation names ride its link; the rest, and the model's
   *   `body`, ride the root. Every affordance becomes a site on the link it
   *   rides (its own link for an articulation), framed in that link. Slots
   *   follow from the contact kinds: a seat 1 `seat`, a `wheel` rim 2 `grip`, a
   *   `handle`, `bar`, `knob`, `slider`, `button`, `trigger` and `crank` 1
   *   `grip`, a `rein` 2 `lead`, a `pedal` and a `stirrup` 1 `foot`, a `socket`
   *   1 `socket`, a `hook` 1 `load`, each bearing the contact's `load` or any
   *   load. Effectors are not inferred: a model that touches the world declares
   *   its own entity.
   *
   * @returns The entity, with the model's id.
   */
  export function fromModel(model: IAutoMovieModel): IAutoMovieEntity {
    if (model.entity !== undefined) return model.entity;
    const bones: IAutoMovieArticulatedRig.IBone[] = [];
    const bodies: IAutoMovieLinkBody[] = [];
    const sites: IAutoMovieSite[] = [];
    const slots: IAutoMovieMotionSlot.ISlot[] = [];
    // World frames at rest, at their bones' places, for re-expressing frames in
    // their links; a humanoid bone has none.
    const rests: IAutoMovieTransform[] = [];
    function restOf(link: string): IAutoMovieTransform | undefined {
      return rests[
        bones.findIndex(
          (bone: IAutoMovieArticulatedRig.IBone): boolean => bone.bone === link,
        )
      ];
    }
    function pushBone(
      bone: IAutoMovieArticulatedRig.IBone,
      rest: IAutoMovieTransform,
    ): void {
      rests[bones.length] = rest;
      bones.push(bone);
    }
    const root: string =
      model.skeleton === null
        ? "root"
        : model.skeleton.bones.find(
            (bone: IAutoMovieBone): boolean => bone.parent === null,
          )!.bone;
    if (model.skeleton === null) {
      pushBone(
        {
          bone: root,
          parent: null,
          rest: IDENTITY,
          joint: { type: "fixed" },
        },
        IDENTITY,
      );
    } else
      for (const bone of model.skeleton.bones)
        bones.push({
          bone: bone.bone,
          parent: bone.parent,
          rest: bone.rest,
          joint: {
            type: "spherical",
            axes:
              bone.axes ??
              AutoMovieEngineHumanoidJointAxes[bone.bone] ??
              AutoMovieEngineDefaultJointAxes,
            limit: humanoidLimit(
              bone.constraint ?? AutoMovieEngineDefaultHumanoidRom[bone.bone],
            ),
          },
        });
    const affordances: readonly IAutoMovieAffordance[] =
      model.affordances ?? [];
    const articulations: readonly IAutoMovieAffordance[] = affordances.filter(
      (affordance: IAutoMovieAffordance): boolean =>
        AutoMovieEngineAffordanceArticulation.KINDS.includes(affordance.kind),
    );
    // Parents before children: a rides chain is acyclic by admission.
    const placed: string[] = [];
    function place(articulation: IAutoMovieAffordance): void {
      if (placed.includes(articulation.id)) return;
      const carrier: IAutoMovieAffordance | undefined =
        articulation.rides === undefined
          ? undefined
          : articulations.find(
              (other: IAutoMovieAffordance): boolean =>
                other.id === articulation.rides,
            );
      if (carrier !== undefined) place(carrier);
      let parent: string = carrier?.id ?? root;
      if (articulation.kind === "pedal" && carrier?.kind === "crank") {
        const level: string = `${articulation.id}#level`;
        pushBone(
          {
            bone: level,
            parent,
            rest: relative(restOf(parent)!, {
              ...articulation.frame,
              rotation: carrier.frame.rotation,
            }),
            joint: {
              type: "continuous",
              axis: { x: 0, y: 1, z: 0 },
              coupling: { type: "ratio", leader: carrier.id, ratio: -1 },
            },
          },
          { ...articulation.frame, rotation: carrier.frame.rotation },
        );
        parent = level;
      }
      pushBone(
        {
          bone: articulation.id,
          parent,
          rest: relative(restOf(parent)!, articulation.frame),
          joint: articulationJoint(articulation),
        },
        articulation.frame,
      );
      placed.push(articulation.id);
      if ((articulation.parts ?? []).length !== 0)
        bodies.push({
          link: articulation.id,
          body: { mass: 0, centerOfMass: null },
          shapes: [],
          parts: [...articulation.parts!],
        });
    }
    for (const articulation of articulations) place(articulation);
    const carried: readonly string[] = bodies.flatMap(
      (body: IAutoMovieLinkBody): string[] => body.parts,
    );
    const rootParts: string[] = model.parts
      .filter(
        (part: IAutoMovieModelPart): boolean =>
          part.attachedBone === null && !carried.includes(part.id),
      )
      .map((part: IAutoMovieModelPart): string => part.id);
    if (model.body !== null || rootParts.length !== 0)
      bodies.unshift({
        link: root,
        body: model.body ?? { mass: 0, centerOfMass: null },
        shapes: [],
        parts: rootParts,
      });
    for (const affordance of affordances) {
      const link: string = articulations.some(
        (articulation: IAutoMovieAffordance): boolean =>
          articulation.id === affordance.id,
      )
        ? affordance.id
        : (affordance.rides ?? root);
      sites.push({
        id: affordance.id,
        link,
        affordance: {
          ...affordance,
          frame: relative(restOf(link) ?? IDENTITY, affordance.frame),
        },
      });
      const slot: IAutoMovieMotionSlot.ISlot | null = slotOf(affordance);
      if (slot !== null) slots.push(slot);
    }
    return {
      id: model.id,
      profile: model.skeleton === null ? null : "humanoid",
      rig: { id: model.skeleton?.id ?? model.id, bones },
      bodies,
      sites,
      slots,
      effectors: [],
    };
  }

  /**
   * Prepare the reader of a planned entity: its root, links and sites by film
   * time, its cycles, and proof of rest before the plan begins.
   *
   * Frames are the prepared entity posed at the plan's pose of the time. A
   * segment face reads the link's own collider at the requested station. Its +Y
   * is the outward surface normal and its +Z follows the link's axis along the
   * surface when the two directions are independent. `rate` answers the root's
   * analytic derivatives where the plan has them and null otherwise, so
   * `AutoMovieEngineMotionFrame.prepareSample` differentiates links and sites
   * centrally. The plan states no claims: `claims` is empty, and the
   * performance's ledger answers for occupancy. Rest is proven through any
   * time before its start, where the plan holds its first pose.
   *
   * @param plan The entity's planned movement.
   * @returns Its reader.
   * @throws {RangeError} When the plan's entity fails admission, as
   *   {@link prepare} does.
   */
  export function prepareReader<Link extends string>(
    plan: IAutoMovieMotionEntityPlan<Link>,
  ): IAutoMovieMotionEntityReader {
    const placed: IPlacedEntity<Link, string> = preparePlaced(plan.entity);
    const frames: IPlacedFrames<Link> = placed.demand();
    const links: readonly ILinkReading[] = placed.links.map(
      (bone: Link, at: number): ILinkReading => {
        const children: readonly number[] = placed.children[at]!;
        const body: IAutoMovieLinkBody<Link> | undefined =
          children.length === 1
            ? plan.entity.bodies.find(
                (own: IAutoMovieLinkBody<Link>): boolean => own.link === bone,
              )
            : undefined;
        return {
          children,
          colliders:
            body === undefined
              ? undefined
              : prepareSegmentColliders(body.shapes),
        };
      },
    );
    return {
      entity: plan.entity.id,
      root: (t: number): IAutoMovieRigidTransform => plan.pose(t).root,
      link: (link: string): ((t: number) => IAutoMovieRigidTransform) => {
        const at: number = placed.places.get(link as Link) ?? -1;
        if (at < 0)
          throw new RangeError(`Entity ${plan.entity.id} has no link ${link}`);
        return (t: number): IAutoMovieRigidTransform =>
          frames(plan.pose(t))[at]!;
      },
      site: (site: string): ((t: number) => IAutoMovieRigidTransform) => {
        const found: IPlacedPart<string> | undefined = placed.sites.find(
          (own: IPlacedPart<string>): boolean => own.id === site,
        );
        if (found === undefined)
          throw new RangeError(`Entity ${plan.entity.id} has no site ${site}`);
        return (t: number): IAutoMovieRigidTransform =>
          found.compose(frames(plan.pose(t))[found.at]!);
      },
      segment: (
        link: string,
        share: number,
        face: IAutoMovieMotionFrameTargetSegment["face"],
      ): ((t: number) => IAutoMovieRigidTransform) => {
        const at: number = placed.places.get(link as Link) ?? -1;
        const reading: ILinkReading | undefined = links[at];
        const children: readonly number[] = reading?.children ?? [];
        if (reading === undefined || children.length !== 1)
          throw new RangeError(
            `Entity ${plan.entity.id}'s link ${link} has ${children.length} children, not one to run toward`,
          );
        const child: number = children[0]!;
        function ends(t: number): ISegmentEnds {
          const world: readonly (IAutoMovieRigidTransform | undefined)[] =
            frames(plan.pose(t));
          const from: IAutoMovieRigidTransform = world[at]!;
          return {
            from,
            axis: AutoMovieEngineVector3.subtract(
              world[child]!.position,
              from.position,
            ),
          };
        }
        if (face === undefined)
          return (t: number): IAutoMovieRigidTransform => {
            const { from, axis }: ISegmentEnds = ends(t);
            return {
              position: AutoMovieEngineVector3.add(
                from.position,
                AutoMovieEngineVector3.scale(axis, share),
              ),
              rotation: from.rotation,
            };
          };
        const refusal: string =
          `Entity ${plan.entity.id} reads no ${face} collider surface on ${link} at ${share}`;
        if (reading.colliders === undefined)
          return (): never => {
            throw new RangeError(refusal);
          };
        const surfaceOf: ISegmentFace = prepareReadSegmentFace(
          reading.colliders,
          share,
          face,
        );
        return (t: number): IAutoMovieRigidTransform => {
          const { from, axis }: ISegmentEnds = ends(t);
          const surface: IAutoMovieRigidTransform | undefined = surfaceOf(
            from,
            axis,
          );
          if (surface === undefined) throw new RangeError(refusal);
          return surface;
        };
      },
      rate: (
        target: IAutoMovieMotionEntityReader.ITarget,
      ): ((t: number) => IAutoMovieMotionFrameSample | null) =>
        target.type === "root"
          ? (t: number): IAutoMovieMotionFrameSample | null => plan.rate(t)
          : (): null => null,
      cycle: (name: string): IAutoMovieMotionCycle | undefined =>
        plan.cycles.find(
          (cycle: IAutoMovieMotionCycle): boolean => cycle.name === name,
        ),
      instant: (name: string): number | undefined =>
        plan.instants.find(
          (candidate: IAutoMovieMotionEntityPlan.IInstant): boolean =>
            candidate.name === name,
        )?.time,
      claims: (): readonly IAutoMovieMotionSlot.IClaim[] => [],
      restsThrough: (t: number): boolean => t <= plan.start,
    };
  }
}

/* An entity admitted by places: its frames by link, its sites and effectors. */
interface IPlacedEntity<Link extends string, Site extends string> {
  /* Its links, parents first; a place is an index of this list. */
  links: readonly Link[];

  /* Each link's place, from the rig's one name index. */
  places: ReadonlyMap<Link, number>;

  /* Each place's child places, in sheet order. */
  children: readonly (readonly number[])[];
  sites: readonly IPlacedPart<Site>[];
  effectors: readonly IPlacedPart<string>[];

  /* The frames of every link or, with `only`, of those links and their ancestors. */
  demand(only?: readonly Link[]): IPlacedFrames<Link>;
  prepareSphericalPath: NonNullable<IAutoMovieEntity.IPrepared<Link, Site>["prepareSphericalPath"]>;
}

/* A site or an effector on its link, by the link's place. */
interface IPlacedPart<Id extends string> {
  id: Id;
  at: number;
  compose: (base: IAutoMovieRigidTransform) => IAutoMovieRigidTransform;
}

/* The world frames of an entity's links at a pose, by the links' places. */
type IPlacedFrames<Link extends string> = (
  pose: IAutoMovieMotionPose<Link>,
) => readonly (IAutoMovieRigidTransform | undefined)[];

function preparePlaced<Link extends string, Site extends string>(
  entity: IAutoMovieEntity<Link, Site>,
): IPlacedEntity<Link, Site> {
  // One binding names the links for the rig and for every part below.
  const binding: IArticulatedRigBinding<Link> = prepareArticulatedRigBinding(
    entity.rig,
  );
  const rig: IAutoMovieArticulatedRigReader<Link> =
    prepareArticulatedRigReader(binding);
  const places: ReadonlyMap<Link, number> = binding.places;
  const sheet: readonly IAutoMovieArticulatedRig.IBone<Link>[] =
    entity.rig.bones;
  const readers: readonly (
    | ((q: IAutoMovieQuaternion) => Rotation)
    | undefined
  )[] = binding.sheet.map(
    (index: number): ((q: IAutoMovieQuaternion) => Rotation) | undefined => {
      const joint: IAutoMovieJoint = sheet[index]!.joint;
      return joint.type === "spherical"
        ? AutoMovieEngineKinematics.prepareDecomposeJointRotation(joint.axes)
        : undefined;
    },
  );
  admitBodies(entity.bodies, places);
  const sites: IAutoMovieSite<Link, Site>[] = admitSites(
    entity.sites,
    places,
  );
  admitSlots(entity.slots, sites);
  const effectors: IAutoMovieEffector<Link>[] = admitEffectors(
    entity.effectors,
    binding,
  );
  return {
    links: binding.bones,
    places,
    children: binding.children,
    prepareSphericalPath: (parent, chain) => {
      const read = rig.prepareSphericalPath?.(parent, chain);
      if (read === undefined) return undefined;
      const charts: ((rotation: IAutoMovieQuaternion) => Rotation)[] = [];
      for (const link of chain) {
        const chart = readers[places.get(link) ?? -1];
        if (chart === undefined) return undefined;
        charts.push(chart);
      }
      return (frame, rotations) => read(frame, charts.map((chart, index) => {
        const rotation = rotations[index];
        return rotation === undefined ? undefined : chart(rotation);
      }));
    },
    sites: sites.map(
      (site: IAutoMovieSite<Link, Site>): IPlacedPart<Site> => ({
        id: site.id,
        at: places.get(site.link) ?? -1,
        compose: prepareCompose({
          position: site.affordance.frame.translation,
          rotation: site.affordance.frame.rotation,
        }),
      }),
    ),
    effectors: effectors.map(
      (effector: IAutoMovieEffector<Link>): IPlacedPart<string> => ({
        id: effector.id,
        at: places.get(effector.link) ?? -1,
        compose: prepareCompose(effector.contact),
      }),
    ),
    demand: (only?: readonly Link[]): IPlacedFrames<Link> => {
      const demand: IAutoMovieArticulatedRigReader.IDemand = rig.demand(only);
      return (
        pose: IAutoMovieMotionPose<Link>,
      ): readonly (IAutoMovieRigidTransform | undefined)[] => {
        const angles: (Rotation | undefined)[] = [];
        for (const [link, rotation] of Object.entries(pose.links) as [
          Link,
          IAutoMovieQuaternion | undefined,
        ][]) {
          if (rotation === undefined) continue;
          const at: number = places.get(link) ?? -1;
          const read: ((q: IAutoMovieQuaternion) => Rotation) | undefined =
            readers[at];
          if (read === undefined)
            throw new RangeError(`No spherical link ${link} to rotate`);
          angles[at] = read(rotation);
        }
        const travels: (number | undefined)[] = [];
        const order: number[] = [];
        for (const [link, value] of Object.entries(pose.travels) as [
          Link,
          number | undefined,
        ][]) {
          if (value === undefined) continue;
          const at: number = places.get(link) ?? -1;
          if (at < 0)
            throw new RangeError(`No one-axis articulated bone ${link}`);
          travels[at] = value;
          order.push(at);
        }
        return demand
          .read(
            angles,
            {
              translation: pose.root.position,
              rotation: pose.root.rotation,
              scale: { x: 1, y: 1, z: 1 },
            },
            travels,
            order,
          )
          .map(
            (
              frame: IAutoMovieTransform | undefined,
            ): IAutoMovieRigidTransform | undefined =>
              frame === undefined
                ? undefined
                : { position: frame.translation, rotation: frame.rotation },
          );
      };
    },
  };
}

type Rotation = Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">;

/* A segment's frame and the vector to its child, world metres. */
interface ISegmentEnds {
  from: IAutoMovieRigidTransform;
  axis: IAutoMovieVector3;
}

/* A link with what its plan's reader reads of it. */
interface ILinkReading {
  /* Its children's places. */
  children: readonly number[];

  /* The faces of its own body, when it has one child and a usable collider. */
  colliders: ISegmentColliders | undefined;
}

/* The link-local bounds and distance field retained by the plan's reader. */
interface ISegmentColliders extends IAutoMoviePhysicalShapeBounds.IResult {
  read(point: IAutoMovieVector3): { distance: number };
}

function prepareSegmentColliders(
  shapes: readonly IAutoMoviePhysicalShape[],
): ISegmentColliders | undefined {
  const reads: ReturnType<
    ReturnType<typeof preparePhysicalShapeDistanceRead>
  >[] = [];
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const source of shapes) {
    if (
      source.kind !== "box" &&
      source.kind !== "capsule" &&
      source.kind !== "hull" &&
      source.kind !== "sphere"
    )
      continue;
    // Distance readers retain geometry. Copy the admitted body collider so its
    // local pose and the extent used for tracing come from the same snapshot.
    const shape: IAutoMoviePhysicalShape = structuredClone(source);
    try {
      const bounds: IAutoMoviePhysicalShapeBounds.IResult =
        preparePhysicalShapeBounds(shape)(
          ORIGIN,
        );
      const axes = ["x", "y", "z"] as const;
      if (axes.some((axis): boolean => bounds.min[axis] >= bounds.max[axis]))
        continue;
      reads.push(
        preparePhysicalShapeDistanceRead(shape)(ORIGIN),
      );
      for (const axis of axes) {
        min[axis] = Math.min(min[axis], bounds.min[axis]);
        max[axis] = Math.max(max[axis], bounds.max[axis]);
      }
    } catch (error) {
      // An unusable collider cannot supply a face. The link's axis remains
      // readable, as do any other usable colliders on the same link.
      if (!(error instanceof RangeError)) throw error;
    }
  }
  if (reads.length === 0) return undefined;
  return {
    min,
    max,
    read: (point: IAutoMovieVector3): { distance: number } => {
      let distance: number = Infinity;
      for (const read of reads)
        distance = Math.min(distance, read(point, point));
      return { distance };
    },
  };
}

const FACE_DIRECTIONS: Record<
  NonNullable<IAutoMovieMotionFrameTargetSegment["face"]>,
  IAutoMovieVector3
> = {
  front: { x: 0, y: 0, z: 1 },
  back: { x: 0, y: 0, z: -1 },
  left: { x: 1, y: 0, z: 0 },
  right: { x: -1, y: 0, z: 0 },
};

/* A face's surface frame from its segment's frame and world axis. */
type ISegmentFace = (
  frame: IAutoMovieRigidTransform,
  worldAxis: IAutoMovieVector3,
) => IAutoMovieRigidTransform | undefined;

/*
 * Prepare to trace the station in link coordinates, then place its surface
 * frame.
 */
function prepareReadSegmentFace(
  colliders: ISegmentColliders,
  ratio: number,
  face: NonNullable<IAutoMovieMotionFrameTargetSegment["face"]>,
): ISegmentFace {
  const outward: IAutoMovieVector3 = FACE_DIRECTIONS[face];
  const edge: IAutoMovieVector3 =
    face === "front" || face === "left" ? colliders.max : colliders.min;
  return (
    frame: IAutoMovieRigidTransform,
    worldAxis: IAutoMovieVector3,
  ): IAutoMovieRigidTransform | undefined => {
  // GodotPhysicsDirectSpaceState3D::intersect_ray also finds the hit in the
  // collider's local coordinates before returning a world point and normal.
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(frame.rotation),
      worldAxis,
    );
    const station: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      axis,
      ratio,
    );
    const reach: number = AutoMovieEngineVector3.dot(
      outward,
      AutoMovieEngineVector3.subtract(edge, station),
    );
    if (!Number.isFinite(reach) || reach < 0) return undefined;
    const hit = AutoMovieEnginePhysicalShapeRay.cast(
      colliders.read,
      AutoMovieEngineVector3.addScaled(station, outward, reach),
      AutoMovieEngineVector3.scale(outward, -1),
      reach,
    );
    if (
    hit === undefined ||
    !(AutoMovieEngineVector3.dot(hit.normal, outward) > 0)
  )
    return undefined;
    const y: IAutoMovieVector3 = hit.normal;
    let along: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      axis,
      y,
      -AutoMovieEngineVector3.dot(axis, y),
    );
    if (AutoMovieEngineVector3.length(along) <= 1e-10) {
      const reference: IAutoMovieVector3 =
      Math.abs(y.y) < Math.abs(y.z)
        ? { x: 0, y: 1, z: 0 }
        : FACE_DIRECTIONS.front;
      along = AutoMovieEngineVector3.addScaled(
      reference,
      y,
      -AutoMovieEngineVector3.dot(reference, y),
    );
    }
    const z: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(along);
    return prepareCompose({
    position: hit.point,
    rotation: AutoMovieEngineMath.quaternionFromBasis(
      AutoMovieEngineVector3.cross(y, z),
      y,
      z,
    ),
  })(frame);
  };
}

function admitBodies<Link extends string>(
  bodies: readonly IAutoMovieLinkBody<Link>[],
  links: ReadonlyMap<Link, number>,
): void {
  const owners: Set<Link> = new Set();
  const parts: Set<string> = new Set();
  for (const body of bodies) {
    if (!links.has(body.link))
      throw new RangeError(`A body names no link ${body.link}`);
    if (owners.has(body.link))
      throw new RangeError(`Link ${body.link} has two bodies`);
    owners.add(body.link);
    for (const part of body.parts) {
      if (parts.has(part)) throw new RangeError(`Part ${part} rides two links`);
      parts.add(part);
    }
  }
}

function admitSites<Link extends string, Site extends string>(
  sites: readonly IAutoMovieSite<Link, Site>[],
  links: ReadonlyMap<Link, number>,
): IAutoMovieSite<Link, Site>[] {
  const ids: Set<Site> = new Set();
  for (const site of sites) {
    if (!links.has(site.link))
      throw new RangeError(`Site ${site.id} names no link ${site.link}`);
    if (ids.has(site.id)) throw new RangeError(`Site ${site.id} repeats`);
    if (site.affordance.id !== site.id)
      throw new RangeError(
        `Site ${site.id} carries affordance ${site.affordance.id}`,
      );
    ids.add(site.id);
  }
  // Copies keep the prepared entity independent of later edits.
  return sites.map(
    (site: IAutoMovieSite<Link, Site>): IAutoMovieSite<Link, Site> => ({
      ...site,
      affordance: {
        ...site.affordance,
        frame: {
          translation: { ...site.affordance.frame.translation },
          rotation: { ...site.affordance.frame.rotation },
          scale: { ...site.affordance.frame.scale },
        },
      },
    }),
  );
}

function admitSlots<Site extends string>(
  slots: readonly IAutoMovieMotionSlot.ISlot<Site>[],
  sites: readonly IAutoMovieSite<string, Site>[],
): void {
  const seen: Site[] = [];
  for (const slot of slots) {
    if (
      !sites.some(
        (site: IAutoMovieSite<string, Site>): boolean => site.id === slot.site,
      )
    )
      throw new RangeError(`A slot names no site ${slot.site}`);
    if (seen.includes(slot.site))
      throw new RangeError(`Site ${slot.site} has two slots`);
    seen.push(slot.site);
    if (slot.roles.length === 0)
      throw new RangeError(`Slot ${slot.site} admits no role`);
    if (!Number.isInteger(slot.capacity) || slot.capacity < 1)
      throw new RangeError(`Slot ${slot.site} needs a positive whole capacity`);
    if (slot.load < 0)
      throw new RangeError(`Slot ${slot.site} needs a load of at least zero`);
  }
}

function admitEffectors<Link extends string>(
  effectors: readonly IAutoMovieEffector<Link>[],
  binding: IArticulatedRigBinding<Link>,
): IAutoMovieEffector<Link>[] {
  function boneOf(link: Link): IPreparedArticulation<Link> | undefined {
    return binding.ordered[binding.places.get(link) ?? -1];
  }
  const ids: Set<string> = new Set();
  for (const effector of effectors) {
    if (boneOf(effector.link) === undefined)
      throw new RangeError(
        `Effector ${effector.id} names no link ${effector.link}`,
      );
    if (ids.has(effector.id))
      throw new RangeError(`Effector ${effector.id} repeats`);
    ids.add(effector.id);
    const chain: readonly Link[] = effector.chain;
    if (chain.length === 0) continue;
    if (chain[chain.length - 1] !== effector.link)
      throw new RangeError(`Effector ${effector.id}'s chain ends off its link`);
    for (let i: number = 1; i < chain.length; i++)
      if (boneOf(chain[i]!)?.parent !== chain[i - 1])
        throw new RangeError(
          `Effector ${effector.id}'s chain breaks at ${chain[i]}`,
        );
  }
  return effectors.map(
    (effector: IAutoMovieEffector<Link>): IAutoMovieEffector<Link> => ({
      ...effector,
      contact: {
        position: { ...effector.contact.position },
        rotation: { ...effector.contact.rotation },
      },
      chain: [...effector.chain],
    }),
  );
}

function prepareCompose(
  local: IAutoMovieRigidTransform,
): (base: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  return (base: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
    position: AutoMovieEngineVector3.add(
      base.position,
      AutoMovieEngineQuaternion.rotateVector(base.rotation, local.position),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(base.rotation, local.rotation),
  });
}

const IDENTITY: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

/* The world origin as a pose's root. */
const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/*
 * A frame at rest re-expressed in its link's rest frame: base⁻¹ · frame,
 * unit scale.
 */
function relative(
  base: IAutoMovieTransform,
  frame: IAutoMovieTransform,
): IAutoMovieTransform {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    base.rotation,
  );
  return {
    translation: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(frame.translation, base.translation),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
    scale: { x: 1, y: 1, z: 1 },
  };
}

/*
 * An articulation affordance's joint, by the axis its kind moves about or
 * along in its own frame (`AutoMovieAffordanceKind`), with the engine's travel
 * range and its `follows` coupling.
 */
function articulationJoint(affordance: IAutoMovieAffordance): IAutoMovieJoint {
  const coupling: IAutoMovieJointCoupling | undefined =
    affordance.follows === undefined
      ? undefined
      : couplingOf(affordance.follows);
  const extra: { coupling?: IAutoMovieJointCoupling } =
    coupling === undefined ? {} : { coupling };
  const travel: IAutoMovieAffordanceTravelRange.IResult =
    AutoMovieEngineAffordanceValidation.affordanceTravelRange(affordance);
  const limit: IAutoMovieJointRevolute["limit"] = {
    type: "range",
    min: travel.minimum ?? -Infinity,
    max: travel.maximum ?? Infinity,
  };
  if (affordance.kind === "slider")
    return { type: "prismatic", axis: { x: 1, y: 0, z: 0 }, limit, ...extra };
  if (
    affordance.kind === "button" ||
    affordance.kind === "pedal" ||
    affordance.kind === "trigger"
  )
    return { type: "prismatic", axis: { x: 0, y: -1, z: 0 }, limit, ...extra };
  if (travel.minimum === null && travel.maximum === null)
    return { type: "continuous", axis: { x: 0, y: 1, z: 0 }, ...extra };
  return { type: "revolute", axis: { x: 0, y: 1, z: 0 }, limit, ...extra };
}

/*
 * An affordance coupling as a joint coupling keyed by the leader
 * articulation's link (its id).
 */
function couplingOf(
  input: IAutoMovieAffordanceCoupling,
): IAutoMovieJointCoupling {
  const reversible: { reversible?: boolean } =
    input.reversible === undefined ? {} : { reversible: input.reversible };
  if (input.type === "ratio")
    return {
      type: "ratio",
      leader: input.id,
      ratio: input.ratio,
      ...reversible,
    };
  return {
    type: "table",
    leader: input.id,
    points: input.table.map(
      (
        point: IAutoMovieAffordanceCoupling.IPoint,
      ): IAutoMovieJointCoupling.IPoint => ({
        leader: point.leader,
        follower: point.follower,
      }),
    ),
    ...reversible,
  };
}

/*
 * A humanoid bone's clinical limit, free when the bone has none and the
 * default table names none.
 */
function humanoidLimit(
  constraint: IAutoMovieJointConstraint | undefined,
): IAutoMovieJointSpherical["limit"] {
  return constraint === undefined
    ? { type: "free" }
    : { type: "clinical", constraint };
}

/*
 * The slot a contact kind offers, or null for a contact nobody occupies
 * (a surface, a ledge, an aperture, a hinge's axis).
 */
function slotOf(
  affordance: IAutoMovieAffordance,
): IAutoMovieMotionSlot.ISlot | null {
  function slot(
    role: IAutoMovieMotionSlot.Role,
    capacity: number,
  ): IAutoMovieMotionSlot.ISlot {
    return {
      site: affordance.id,
      roles: [role],
      capacity,
      load: affordance.load ?? Infinity,
    };
  }
  switch (affordance.kind) {
    case "seat":
      return slot("seat", 1);
    case "wheel":
      return slot("grip", 2);
    case "handle":
    case "bar":
    case "knob":
    case "slider":
    case "button":
    case "trigger":
    case "crank":
      return slot("grip", 1);
    case "rein":
      return slot("lead", 2);
    case "pedal":
    case "stirrup":
      return slot("foot", 1);
    case "socket":
      return slot("socket", 1);
    case "hook":
      return slot("load", 1);
    case "surface":
    case "ledge":
    case "stack-top":
    case "aperture":
    case "circular-aperture":
    case "hinge":
      return null;
  }
}
