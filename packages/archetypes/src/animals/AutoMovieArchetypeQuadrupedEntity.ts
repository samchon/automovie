import {
  AutoMovieEngineEntity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieQuadrupedLink,
  IAutoMovieArticulatedRig,
  IAutoMovieEffector,
  IAutoMovieEntity,
  IAutoMovieLinkBody,
  IAutoMovieModelPart,
  IAutoMovieMotionSlot,
  IAutoMoviePrimitiveGeometry,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeConvexCell } from "../core/AutoMovieArchetypeConvexCell";
import { AutoMovieArchetypeMass } from "../core/AutoMovieArchetypeMass";
import type { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedSkeleton } from "./AutoMovieArchetypeQuadrupedSkeleton";
import { QuadrupedCarriage } from "../internal/quadruped-placement/QuadrupedCarriage";
import { QuadrupedJoints } from "../internal/quadruped-anatomy/QuadrupedJoints";
import { QuadrupedRecord } from "../internal/quadruped-placement/QuadrupedRecord";
import { QuadrupedScapula } from "../internal/quadruped-anatomy/QuadrupedScapula";

/**
 * A quadruped as an entity: its rig, the four feet it touches the ground with
 * and the contacts its tack offers, for the legged locomotion law and the laws
 * of the people who ride, lead or groom it.
 *
 * Use it to hand a horse, a dog, a camel or any animal a quadruped producer
 * builds to a law that reads entities (`IAutoMovieEntity`). The model itself is
 * unchanged; the entity is derived from it.
 */
export namespace AutoMovieArchetypeQuadrupedEntity {
  /**
   * Derive an animal's entity.
   *
   * - **Rig:** the animal's bars as typed links (`AutoMovieQuadrupedLink`), the
   *   trunk the root, each joint as the skeleton reads it
   *   (`AutoMovieArchetypeQuadrupedSkeleton.prepareOf`). A pose's `root` places the
   *   model's origin, so a trajectory's placement poses the animal standing on it.
   * - **Effectors:** one per limb, its id the limb's (`leftFore`, `rightFore`,
   *   `leftHind`, `rightHind`, the gait table's limbs), of the species' foot
   *   kind (`ISpecies.foot`), on the limb's pastern. Its contact is the sole:
   *   the lowest point of the pastern bar's lower end at rest, on the floor the
   *   animal stands on (a tilted cylinder's rim, an upright cylinder's end
   *   centre on its axis, a capsule's cap), with `+Y`
   *   the sole's outward normal, down at rest, and `+Z` forward. Its chain runs
   *   from the shoulder blade (fore) or the femur (hind) down to the pastern.
   *   The cannon folds along positive flexion at the carpus and negative
   *   flexion at the hock in the gait's swing.
   *   `options.pelvis` also measures a `haunches` pelvis contact on its
   *   hindquarters solid when that solid can bear a sit with the foreleg
   *   roots in place.
   * - **Sites and slots:** the animal's contacts as the engine lowers a model's
   *   affordances (`AutoMovieEngineEntity.fromModel`), each carried by the link
   *   it rides: a contact the species nods with the head
   *   (`ISpecies.noddingContacts`) rides the head, every other contact the
   *   trunk, at the frame it has at rest.
   * - **Bodies:** one per link that draws a part. Each bar's link carries its own
   *   bar and the accessories that ride it, the nodding tack on the head and
   *   the rest on the trunk, so `AutoMovieEngineEntity.draw` moves every part
   *   with its link. A link's mass is the sum of its parts' masses as the
   *   producer distributed the animal's (`AutoMovieArchetype.masses`, the
   *   species' cited segment shares where it has them, else by volume), so the
   *   links weigh the whole animal; its centre is its parts', in its frame.
   *
   * @param animal An animal a quadruped producer built, at rest.
   * @param options Additional supports a posture reader will use.
   * @returns The admitted entity, with the animal's id and the `quadruped`
   *   profile.
   * @throws {AutoMovieArchetypeRefusal} When the animal is no quadruped's.
   * @throws {RangeError} For a missing or malformed bar, as the skeleton's
   *   reader refuses it.
   */
  export function of<Affordance extends string, Dimension extends string>(
    animal: AutoMovieArchetype<Affordance, Dimension>,
    options?: IOptions,
  ): IAutoMovieEntity<AutoMovieQuadrupedLink> {
    const species: AutoMovieArchetypeQuadruped.ISpecies =
      QuadrupedRecord(animal).species;
    const rig: IAutoMovieArticulatedRig<AutoMovieQuadrupedLink> =
      AutoMovieArchetypeQuadrupedSkeleton.prepareOf(animal)(animal);
    const rest: Readonly<
      Record<AutoMovieQuadrupedLink, IAutoMovieRigidTransform>
    > = AutoMovieEngineEntity.prepare<AutoMovieQuadrupedLink, string>({
      id: animal.id,
      profile: "quadruped",
      rig,
      bodies: [],
      sites: [],
      slots: [],
      effectors: [],
    }).pose({ root: IDENTITY, links: {}, travels: {} }).links;
    const soles: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
    > = QuadrupedJoints.read(animal).limbs;
    const effectors: IAutoMovieEffector<AutoMovieQuadrupedLink>[] =
      AutoMovieArchetypeQuadrupedBody.LIMBS.map(
        (
          limb: AutoMovieArchetypeQuadrupedBody.Limb,
        ): IAutoMovieEffector<AutoMovieQuadrupedLink> => {
          const bones: readonly AutoMovieQuadrupedLink[] =
            AutoMovieArchetypeQuadrupedBody.BONES[limb];
          const pastern: AutoMovieQuadrupedLink = bones[bones.length - 1]!;
          const scapula: AutoMovieQuadrupedLink | null =
            limb === "leftFore" || limb === "rightFore"
              ? QuadrupedScapula.BONES[limb]
              : null;
          const sole: IAutoMovieVector3 = lowest(
            animal.parts.find(
              (part: IAutoMovieModelPart): boolean => part.id === pastern,
            )!,
            soles[limb][soles[limb].length - 1]!,
          );
          return {
            id: limb,
            kind: species.foot,
            link: pastern,
            contact: local(rest[pastern], { position: sole, rotation: SOLE }),
            chain: scapula === null ? [...bones] : [scapula, ...bones],
            side: limb.startsWith("left") ? "left" : "right",
            swingFold: {
              link: bones[bones.length - 2]!,
              direction: scapula === null ? -1 : 1,
            },
          };
        },
      );
    if (options?.pelvis === true) {
      const contact: IAutoMovieEffector<AutoMovieQuadrupedLink> | null =
        haunches(animal, rest, effectors);
      if (contact !== null) effectors.push(contact);
    }
    const lowered: IAutoMovieEntity = AutoMovieEngineEntity.fromModel(animal);
    const sites: IAutoMovieSite<AutoMovieQuadrupedLink>[] = lowered.sites
      .filter((site: IAutoMovieSite): boolean => site.link === "root")
      .map((site: IAutoMovieSite): IAutoMovieSite<AutoMovieQuadrupedLink> => {
        const link: AutoMovieQuadrupedLink = (
          species.noddingContacts ?? []
        ).includes(site.id)
          ? "head"
          : "trunk";
        const frame: IAutoMovieRigidTransform = local(rest[link], {
          position: site.affordance.frame.translation,
          rotation: site.affordance.frame.rotation,
        });
        return {
          id: site.id,
          link,
          affordance: {
            ...site.affordance,
            frame: {
              translation: frame.position,
              rotation: frame.rotation,
              scale: { ...site.affordance.frame.scale },
            },
          },
        };
      });
    const kept: ReadonlySet<string> = new Set(
      sites.map(
        (site: IAutoMovieSite<AutoMovieQuadrupedLink>): string => site.id,
      ),
    );
    const entity: IAutoMovieEntity<AutoMovieQuadrupedLink> = {
      id: animal.id,
      profile: "quadruped",
      rig,
      bodies: bodies(animal, species, rig, rest),
      sites,
      slots: lowered.slots.filter((slot: IAutoMovieMotionSlot.ISlot): boolean =>
        kept.has(slot.site),
      ),
      effectors,
    };
    // Admit it as every reader will.
    AutoMovieEngineEntity.prepare(entity);
    return entity;
  }

  /** Contacts prepared in addition to the gait's four feet. */
  export interface IOptions {
    /** Locate the hindquarters' support for a sit, when the rig has one. */
    pelvis?: boolean;
  }
}

/**
 * The first hindquarters vertex to touch the standing plane when the body
 * turns back around its foreleg roots. Packard and Alvarez's Canid Ethogram
 * defines a sit by contact at the rear with the forelegs extended.
 *
 * A point finds the plane when its vertical drop from the pivot is
 * `dy cos(angle) + dz sin(angle)`. The rising branch of this cosine gives
 * each vertex's first angle directly. The smallest is the hull's support.
 */
function haunches(
  animal: AutoMovieArchetype,
  rest: Readonly<Record<AutoMovieQuadrupedLink, IAutoMovieRigidTransform>>,
  feet: readonly IAutoMovieEffector<AutoMovieQuadrupedLink>[],
): IAutoMovieEffector<AutoMovieQuadrupedLink> | null {
  const part: IAutoMovieModelPart | undefined = animal.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === "hindquarters",
  );
  const cell: AutoMovieArchetypeConvexCell.ICell | undefined =
    animal.convexCells.get("hindquarters");
  if (
    part?.transform === undefined ||
    part.transform === null ||
    cell?.geometry !== part.geometry
  )
    return null;
  const frame: NonNullable<IAutoMovieModelPart["transform"]> = part.transform;
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(
      rest.leftForeScapula.position,
      rest.rightForeScapula.position,
    ),
    0.5,
  );
  const floor: number = Math.min(
    ...feet.map((foot: IAutoMovieEffector<AutoMovieQuadrupedLink>): number =>
      rest[foot.link].position.y +
      AutoMovieEngineQuaternion.rotateVectorY(
        rest[foot.link].rotation,
        foot.contact.position,
      ),
    ),
  );
  const height: number = pivot.y - floor;
  let contact: IAutoMovieVector3 | null = null;
  let angle: number = Math.PI / 2;
  for (const vertex of cell.points) {
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.translation,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, vertex),
    );
    const dy: number = pivot.y - point.y;
    const dz: number = pivot.z - point.z;
    const distance: number = Math.hypot(dy, dz);
    if (dy >= height || dz <= 0 || distance < height) continue;
    const touch: number = Math.atan2(dz, dy) - Math.acos(height / distance);
    if (touch >= angle) continue;
    contact = point;
    angle = touch;
  }
  if (contact === null) return null;
  const pitch: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
      (angle * 180) / Math.PI,
    );
  return {
    id: "haunches",
    kind: "pelvis",
    link: "hindquarters",
    contact: local(rest.hindquarters, {
      position: contact,
      rotation: AutoMovieEngineQuaternion.multiply(pitch, SOLE),
    }),
    chain: [],
  };
}

/*
 * The links' bodies: each bar's link carries its own bar and the accessories
 * that ride it (`QuadrupedCarriage`), the nodding tack on the head and the
 * rest on the trunk; its mass is the sum of its parts' masses as the producer
 * distributed the animal's mass (`AutoMovieArchetype.masses`), so the links
 * weigh the whole animal, and its centre is theirs, weighted by those masses,
 * in the link's frame.
 */
function bodies<Affordance extends string, Dimension extends string>(
  animal: AutoMovieArchetype<Affordance, Dimension>,
  species: AutoMovieArchetypeQuadruped.ISpecies,
  rig: IAutoMovieArticulatedRig<AutoMovieQuadrupedLink>,
  rest: Readonly<Record<AutoMovieQuadrupedLink, IAutoMovieRigidTransform>>,
): IAutoMovieLinkBody<AutoMovieQuadrupedLink>[] {
  const ids: ReadonlySet<string> = new Set(
    animal.parts.map((part: IAutoMovieModelPart): string => part.id),
  );
  const carried: Map<AutoMovieQuadrupedLink, string[]> = new Map(
    rig.bones.map(
      (
        bone: IAutoMovieArticulatedRig.IBone<AutoMovieQuadrupedLink>,
      ): [AutoMovieQuadrupedLink, string[]] => [
        bone.bone,
        ids.has(bone.bone) ? [bone.bone] : [],
      ],
    ),
  );
  for (const [place, bone] of QuadrupedCarriage.of(
    animal,
    species,
  ).parts.entries())
    if (bone !== undefined)
      carried
        .get(bone === "neck" ? "head" : "trunk")!
        .push(animal.parts[place]!.id);
  const masses: Readonly<Record<string, number>> = animal.masses;
  const result: IAutoMovieLinkBody<AutoMovieQuadrupedLink>[] = [];
  for (const [link, parts] of carried) {
    if (parts.length === 0) continue;
    const mass: number = parts.reduce(
      (sum: number, id: string): number => sum + (masses[id] ?? 0),
      0,
    );
    const own: IAutoMovieModelPart[] = animal.parts.filter(
      (part: IAutoMovieModelPart): boolean => parts.includes(part.id),
    );
    const centre: IAutoMovieVector3 | null =
      mass > 0
        ? AutoMovieArchetypeMass.of(
            own,
            mass,
            {},
            Object.fromEntries(
              parts.map((id: string): [string, number] => [
                id,
                masses[id] ?? 0,
              ]),
            ),
            new Map(
              [...animal.convexCells].filter(
                ([id]: [string, AutoMovieArchetypeConvexCell.ICell]): boolean =>
                  parts.includes(id),
              ),
            ),
          ).centerOfMass
        : null;
    result.push({
      link,
      body: {
        mass,
        centerOfMass:
          centre === null
            ? null
            : local(rest[link], {
                position: centre,
                rotation: IDENTITY.rotation,
              }).position,
      },
      shapes: [],
      parts,
    });
  }
  return result;
}

/* The world origin. */
const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/*
 * A sole's attitude at rest in the model's frame: a half turn about the
 * forward axis, so its +Y points down out of the sole and its +Z stays forward.
 */
const SOLE: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };

/*
 * The lowest point of a bar's lower end at rest: the end's centre, moved by a
 * capsule's cap radius straight down, or for a tilted cylinder to the point of
 * its end rim that sits lowest, so a standing animal's sole is the point on
 * the floor. An upright cylinder's end is level, every point of it lowest, and
 * its sole is the end's centre on the bar's axis: a half turn's quaternion
 * leaves its axis a rounding of about 1e-16 off vertical, whose direction
 * would otherwise pick a rim point a whole radius off the axis, the same way
 * for a left and a right paw.
 */
function lowest(
  part: IAutoMovieModelPart,
  end: IAutoMovieVector3,
): IAutoMovieVector3 {
  if (part.geometry.type !== "primitive") return end;
  const shape: IAutoMoviePrimitiveGeometry = part.geometry;
  if (shape.shape.type === "capsule")
    return { x: end.x, y: end.y - shape.shape.radius, z: end.z };
  if (shape.shape.type !== "cylinder") return end;
  // A part without a transform sits at its attachment's identity.
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    part.transform?.rotation ?? IDENTITY.rotation,
    { x: 0, y: 1, z: 0 },
  );
  // The rim's lowest point lies along down's part across the bar's axis.
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    { x: 0, y: -1, z: 0 },
    AutoMovieEngineVector3.scale(axis, -axis.y),
  );
  const length: number = AutoMovieEngineVector3.length(across);
  return length <= LEVEL
    ? end
    : AutoMovieEngineVector3.add(
        end,
        AutoMovieEngineVector3.scale(across, shape.shape.radius / length),
      );
}

/*
 * The sine of a cylinder's tilt below which its end counts as level: its rim's
 * lowest point then lies less than a billionth of the radius, under a
 * nanometre for any limb, below the end's centre, far under every film bound,
 * while rounding leaves an upright bar's sine near 1e-16.
 */
const LEVEL: number = 1e-9;

/* A model-frame transform re-expressed in a link's rest frame. */
function local(
  link: IAutoMovieRigidTransform,
  frame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    link.rotation,
  );
  return {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(frame.position, link.position),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
  };
}
