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
  IAutoMovieModelPart,
  IAutoMovieMotionSlot,
  IAutoMoviePrimitiveGeometry,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedSkeleton } from "./AutoMovieArchetypeQuadrupedSkeleton";
import { QuadrupedJoints } from "./quadruped/QuadrupedJoints";
import { QuadrupedRecord } from "./quadruped/QuadrupedRecord";
import { QuadrupedScapula } from "./quadruped/QuadrupedScapula";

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
   *   (`AutoMovieArchetypeQuadrupedSkeleton.of`). A pose's `root` places the
   *   model's origin, so a course's placement poses the animal standing on it.
   * - **Effectors:** one per limb, its id the limb's (`leftFore`, `rightFore`,
   *   `leftHind`, `rightHind`, the gait table's limbs), of the species' foot
   *   kind (`ISpecies.foot`), on the limb's pastern. Its contact is the sole:
   *   the lowest point of the pastern bar's lower end at rest, on the floor the
   *   animal stands on (a tilted cylinder's rim, a capsule's cap), with `+Y`
   *   the sole's outward normal, down at rest, and `+Z` forward. Its chain runs
   *   from the shoulder blade (fore) or the femur (hind) down to the pastern.
   * - **Sites and slots:** the animal's contacts as the engine lowers a model's
   *   affordances (`AutoMovieEngineEntity.fromModel`), each carried by the link
   *   it rides: a contact the species nods with the head
   *   (`ISpecies.noddingContacts`) rides the head, every other contact the
   *   trunk, at the frame it has at rest.
   * - **Bodies:** none; the link masses a support check would read are not
   *   produced, so every link is massless.
   *
   * @param animal An animal a quadruped producer built, at rest.
   * @returns The admitted entity, with the animal's id and the `quadruped`
   *   profile.
   * @throws {AutoMovieArchetypeRefusal} When the animal is no quadruped's.
   * @throws {RangeError} For a missing or malformed bar, as the skeleton's
   *   reader refuses it.
   */
  export function of<Affordance extends string, Dimension extends string>(
    animal: AutoMovieArchetype<Affordance, Dimension>,
  ): IAutoMovieEntity<AutoMovieQuadrupedLink> {
    const species: AutoMovieArchetypeQuadruped.ISpecies =
      QuadrupedRecord(animal).species;
    const rig: IAutoMovieArticulatedRig<AutoMovieQuadrupedLink> =
      AutoMovieArchetypeQuadrupedSkeleton.of(animal);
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
            chain:
              limb === "leftFore" || limb === "rightFore"
                ? [QuadrupedScapula.BONES[limb], ...bones]
                : [...bones],
            side: limb.startsWith("left") ? "left" : "right",
          };
        },
      );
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
      bodies: [],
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
 * the floor.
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
  return length === 0
    ? end
    : AutoMovieEngineVector3.add(
        end,
        AutoMovieEngineVector3.scale(across, shape.shape.radius / length),
      );
}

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
