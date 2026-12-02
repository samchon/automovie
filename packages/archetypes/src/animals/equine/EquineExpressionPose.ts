import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeEquineExpressionCue } from "../AutoMovieArchetypeEquineExpressionCue";
import { AutoMovieArchetypeQuadrupedBody } from "../AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../AutoMovieArchetypeQuadrupedSkeleton";
import { ApplyQuadrupedCarrierPose } from "../quadruped/ApplyQuadrupedCarrierPose";
import { QuadrupedRigDelta } from "../quadruped/QuadrupedRigDelta";
import { QuadrupedScapula } from "../quadruped/QuadrupedScapula";
import type { EquineHeadReach } from "./EquineHeadReach";

/*
 * Re-pose one sample of an equid's ride through its rig: the neck and head,
 * each ear about its root, the jaw about its hinge, the upper lip about its
 * root and the tail about its dock.
 *
 * The sample's own bone frames are read by the shared FK reader; the neck, head
 * and tail get new frames and every other bone keeps its own, and a part or
 * contact whose carrier keeps its frame keeps its own transform untouched, so
 * the limbs, the trunk and everything they carry are the base sample's exactly.
 * Each non-bone part rides its declared carrier
 * (`AutoMovieArchetypeQuadrupedSkeleton.apply`'s rigid delta), the head's tack,
 * ears and jaw riding the head; an ear is then turned about its root and the
 * jaw about its hinge. Spans such as the lead and the reins are laid again by
 * the model between their ends, so a rope stays on its halter and its held
 * point.
 */
export namespace EquineExpressionPose {
  /*
   * What one sample's channels ask for, already weighted by their cues' shares.
   */
  export interface IChannels {
    /*
     * The neck's and head's full turns and the share of them shown.
     */
    head?: IHead;

    /*
     * Each ear's target carriage, a direction in the rest model's space for the
     * left ear (the right mirrors X), and its share.
     */
    ears: Partial<Record<AutoMovieArchetypeEquineExpressionCue.Side, IEar>>;

    /*
     * The jaw's opening about its hinge, degrees, ventral positive.
     */
    jaw: number;

    /*
     * The upper lip's curl about its root on the head's lateral axis, degrees,
     * dorsal positive.
     */
    lip: number;

    /*
     * The neck's roll about its own bar at its root, carrying the head,
     * degrees.
     */
    roll: number;

    /*
     * The tail's raise about the trunk's lateral axis and its swing about the
     * trunk's long axis, degrees.
     */
    tail: ITail;
  }

  /*
   * The head channel's turns and share.
   */
  export interface IHead {
    /*
     * The full turns.
     */
    turn: EquineHeadReach.ITurn;

    /*
     * The share shown, 0 to 1.
     */
    share: number;
  }

  /*
   * One ear's target and share.
   */
  export interface IEar {
    /*
     * The carriage's direction for the left ear, rest model space.
     */
    direction: IAutoMovieVector3;

    /*
     * The share shown, 0 to 1.
     */
    share: number;
  }

  /*
   * The tail's raise and swing.
   */
  export interface ITail {
    /*
     * Raise, degrees: positive lifts a tail that hangs back.
     */
    raise: number;

    /*
     * Swing, degrees, about the trunk's long axis.
     */
    swing: number;
  }

  /*
   * The source's rest frames and carriers, prepared once.
   */
  export interface IPrepared {
    /*
     * The trunk bar's rest rotation.
     */
    trunk: IAutoMovieQuaternion;

    /*
     * The head bar's rest rotation.
     */
    head: IAutoMovieQuaternion;

    /*
     * The carrier and role of each part, at the part's place in the source's
     * parts.
     */
    parts: readonly IPart[];

    /*
     * The carrier of each contact, at the contact's place in the source's
     * affordances.
     */
    contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[];
  }

  /*
   * One part's carrier and the role it plays in the channels.
   */
  export interface IPart {
    /*
     * The bone that carries the part: the part's own for a rig bone.
     */
    carrier: AutoMovieArchetypeQuadrupedBody.Bone;

    /*
     * The channel that turns the part about its own root, when it has one.
     */
    role?: "leftEar" | "rightEar" | "jaw" | "lip";
  }

  /*
   * Resolve the source's rest frames and the carrier of each part and contact
   * to their places.
   * Parameter animal: The source animal, whose parts and affordances every
   * sample keeps in order.
   * Parameter nodding: The ids of the parts that turn with the head.
   * Parameter noddingContacts: The ids of the contacts that turn with the neck.
   * Parameter rest: The source's own bone frames at rest.
   * Returns: The prepared source.
   */
  export function prepare(
    animal: {
      readonly parts: readonly IAutoMovieModelPart[];
      readonly affordances: readonly IAutoMovieAffordance[];
    },
    nodding: readonly string[],
    noddingContacts: readonly string[],
    rest: readonly (IAutoMovieTransform | undefined)[],
  ): IPrepared {
    return {
      trunk: rest[AutoMovieArchetypeQuadrupedSkeleton.INDEX.trunk]!.rotation,
      head: rest[AutoMovieArchetypeQuadrupedSkeleton.INDEX.head]!.rotation,
      parts: animal.parts.map((part: IAutoMovieModelPart): IPart => {
        const own: AutoMovieArchetypeQuadrupedBody.Bone | undefined = BONES.find(
          (bone: AutoMovieArchetypeQuadrupedBody.Bone): boolean =>
            bone === part.id,
        );
        const role: IPart["role"] =
          part.id === "leftEar" ||
          part.id === "rightEar" ||
          part.id === "jaw" ||
          part.id === "lip"
            ? part.id
            : undefined;
        return {
          carrier: own ?? (nodding.includes(part.id) ? "head" : "trunk"),
          ...(role === undefined ? {} : { role }),
        };
      }),
      contacts: animal.affordances.map(
        (contact: IAutoMovieAffordance): AutoMovieArchetypeQuadrupedBody.Bone =>
          noddingContacts.includes(contact.id) ? "neck" : "trunk",
      ),
    };
  }

  /*
   * Prepare the re-pose of one sample.
   * Parameter prepared: The source's rest frames and carriers.
   * Returns: The reader of the base ride's sample, the sample's own bone
   * frames, as the shared FK reader reads them from its model, each at its
   * bone's place in AutoMovieArchetypeQuadrupedSkeleton.BONES, and the
   * channels' values: the re-posed sample, at the base sample's placement. The
   * shared FK reader and carrier deltas refuse a malformed model.
   */
  export function preparePose(
    prepared: IPrepared,
  ): <Id extends string, D extends string>(
    sample: AutoMovieArchetypeRide.IPose<Id, D>,
    current: readonly (IAutoMovieTransform | undefined)[],
    channels: IChannels,
  ) => AutoMovieArchetypeRide.IPose<Id, D> {
    const inverseTrunk: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      prepared.trunk,
    );
    const inverseHead: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      prepared.head,
    );
    const swing: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
    const raise: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
    return <Id extends string, D extends string>(
      sample: AutoMovieArchetypeRide.IPose<Id, D>,
      current: readonly (IAutoMovieTransform | undefined)[],
      channels: IChannels,
    ): AutoMovieArchetypeRide.IPose<Id, D> => {
      const animal: AutoMovieArchetype<Id, D> = sample.archetype;
      const posed: (IAutoMovieTransform | undefined)[] = [...current];
      const trunk: IAutoMovieTransform = current[AutoMovieArchetypeQuadrupedSkeleton.INDEX.trunk]!;
      const body: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        trunk.rotation,
        inverseTrunk,
      );

      // The neck turns about its root and carries the poll; the head turns about the moved poll.
      if (
        (channels.head !== undefined && channels.head.share > 0) ||
        channels.roll !== 0
      ) {
        const neck: IAutoMovieTransform = current[AutoMovieArchetypeQuadrupedSkeleton.INDEX.neck]!;
        const head: IAutoMovieTransform = current[AutoMovieArchetypeQuadrupedSkeleton.INDEX.head]!;
        const turned: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareSlerp(
            IDENTITY,
            channels.head?.turn.neck ?? IDENTITY,
          )(channels.head?.share ?? 0);

        // A roll turns the turned neck about its own bar and carries the head with it.
        const roll: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareAxisAngle(
            AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.multiply(turned, neck.rotation),
              {
                x: 0,
                y: 1,
                z: 0,
              },
            ),
          )(channels.roll);
        const turnNeck: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.multiply(roll, turned);
        const turnHead: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.multiply(
            roll,
            AutoMovieEngineQuaternion.prepareSlerp(
              IDENTITY,
              channels.head?.turn.head ?? IDENTITY,
            )(channels.head?.share ?? 0),
          );
        posed[AutoMovieArchetypeQuadrupedSkeleton.INDEX.neck] = {
          ...neck,
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(turnNeck, neck.rotation),
          ),
        };
        posed[AutoMovieArchetypeQuadrupedSkeleton.INDEX.head] = {
          ...head,
          translation: AutoMovieEngineVector3.add(
            neck.translation,
            AutoMovieEngineQuaternion.rotateVector(
              turnNeck,
              AutoMovieEngineVector3.subtract(
                head.translation,
                neck.translation,
              ),
            ),
          ),
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(turnHead, head.rotation),
          ),
        };
      }

      // The tail turns about its dock in the trunk's frame.
      if (channels.tail.raise !== 0 || channels.tail.swing !== 0) {
        const tail: IAutoMovieTransform = current[AutoMovieArchetypeQuadrupedSkeleton.INDEX.tail]!;
        const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          swing(channels.tail.swing),
          raise(channels.tail.raise),
        );
        posed[AutoMovieArchetypeQuadrupedSkeleton.INDEX.tail] = {
          ...tail,
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.multiply(body, local),
                AutoMovieEngineQuaternion.inverse(body),
              ),
              tail.rotation,
            ),
          ),
        };
      }

      const deltas: readonly (AutoMovieArchetypeFrame.IMotion | undefined)[] =
        QuadrupedRigDelta.between(current, posed);
      const head: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        posed[AutoMovieArchetypeQuadrupedSkeleton.INDEX.head]!.rotation,
        inverseHead,
      );
      const parts: IAutoMovieModelPart[] = animal.parts.map(
        (part: IAutoMovieModelPart, index: number): IAutoMovieModelPart => {
          const place: IPart = prepared.parts[index]!;
          const carrier: AutoMovieArchetypeQuadrupedBody.Bone = place.carrier;
          const source: IAutoMovieTransform =
            part.transform ??
            AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 });
          let frame: IAutoMovieTransform =
            posed[AutoMovieArchetypeQuadrupedSkeleton.INDEX[carrier]] !==
            current[AutoMovieArchetypeQuadrupedSkeleton.INDEX[carrier]]
              ? QuadrupedRigDelta.move(source, carrier, deltas, part.id)
              : AutoMovieArchetypeFrame.copy(source);
          if (place.role === "leftEar" || place.role === "rightEar")
            frame = ear(
              part,
              frame,
              channels.ears[place.role === "leftEar" ? "left" : "right"],
              place.role === "leftEar" ? 1 : -1,
              head,
            );
          else if (place.role === "jaw" && channels.jaw !== 0)
            frame = about(
              frame,
              start(part, frame),
              AutoMovieEngineQuaternion.prepareAxisAngle(
                AutoMovieEngineQuaternion.rotateVector(head, {
                  x: 1,
                  y: 0,
                  z: 0,
                }),
              )(channels.jaw),
            );
          else if (place.role === "lip" && channels.lip !== 0)
            frame = about(
              frame,
              start(part, frame),
              AutoMovieEngineQuaternion.prepareAxisAngle(
                AutoMovieEngineQuaternion.rotateVector(head, {
                  x: 1,
                  y: 0,
                  z: 0,
                }),
              )(-channels.lip),
            );
          return {
            ...ApplyQuadrupedCarrierPose.copy(part),
            transform: frame,
          };
        },
      );
      const frames: Map<string, IAutoMovieTransform> = new Map(
        animal.affordances.map(
          (
            contact: IAutoMovieAffordance,
            index: number,
          ): [string, IAutoMovieTransform] => {
            const carrier: AutoMovieArchetypeQuadrupedBody.Bone =
              prepared.contacts[index]!;
            return [
              contact.id,
              posed[AutoMovieArchetypeQuadrupedSkeleton.INDEX[carrier]] !==
              current[AutoMovieArchetypeQuadrupedSkeleton.INDEX[carrier]]
                ? QuadrupedRigDelta.move(
                    contact.frame,
                    carrier,
                    deltas,
                    contact.id,
                  )
                : AutoMovieArchetypeFrame.copy(contact.frame),
            ];
          },
        ),
      );
      return {
        archetype: animal.reposed(parts, frames),
        placement: AutoMovieArchetypeFrame.copy(sample.placement),
      };
    };
  }

  /*
   * Turn an ear about its root toward its carriage, carried into the current
   * head's frame.
   */
  function ear(
    part: IAutoMovieModelPart,
    frame: IAutoMovieTransform,
    channel: IEar | undefined,
    sign: number,
    head: IAutoMovieQuaternion,
  ): IAutoMovieTransform {
    if (channel === undefined || channel.share <= 0) return frame;
    const now: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      {
        x: 0,
        y: 1,
        z: 0,
      },
    );
    const wanted: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      head,
      AutoMovieEngineVector3.normalize({
        x: sign * channel.direction.x,
        y: channel.direction.y,
        z: channel.direction.z,
      }),
    );
    return about(
      frame,
      start(part, frame),
      AutoMovieEngineQuaternion.prepareSlerp(
        IDENTITY,
        AutoMovieEngineMath.rotationBetween(now, wanted),
      )(channel.share),
    );
  }

  /*
   * The end of a part's local +Y from which it hangs: a bar's start, a plate's
   * root.
   */
  function start(
    part: IAutoMovieModelPart,
    frame: IAutoMovieTransform,
  ): IAutoMovieVector3 {
    const geometry: IAutoMovieModelPart["geometry"] = part.geometry;
    const length: number =
      geometry.type === "primitive" &&
      (geometry.shape.type === "box" ||
        geometry.shape.type === "cylinder" ||
        geometry.shape.type === "capsule")
        ? geometry.shape.height
        : 0;
    return AutoMovieEngineVector3.subtract(
      frame.translation,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
        x: 0,
        y: length / 2,
        z: 0,
      }),
    );
  }

  /*
   * A rigid turn of a frame about a pivot.
   */
  function about(
    frame: IAutoMovieTransform,
    pivot: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieTransform {
    return AutoMovieArchetypeFrame.move(
      {
        rotation,
        translation: AutoMovieEngineVector3.subtract(
          pivot,
          AutoMovieEngineQuaternion.rotateVector(rotation, pivot),
        ),
      },
      frame,
    );
  }
}

/*
 * The rig's own bones, which carry themselves.
 */
const BONES: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = [
  "trunk",
  "hindquarters",
  "neck",
  "head",
  "tail",
  ...Object.values(QuadrupedScapula.BONES),
  ...AutoMovieArchetypeQuadrupedBody.LIMBS.flatMap(
    (
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
    ): readonly AutoMovieArchetypeQuadrupedBody.Bone[] =>
      AutoMovieArchetypeQuadrupedBody.BONES[limb],
  ),
];

/*
 * The identity turn.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
