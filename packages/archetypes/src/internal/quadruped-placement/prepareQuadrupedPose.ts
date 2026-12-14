import {
  AutoMovieEngineKinematics,
  AutoMovieEngineModelValidation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
  IAutoMovieConstraintError,
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import { prepareResolveArchetypeSpanParts } from "../articulated-placement/prepareResolveArchetypeSpanParts";
import { stateSpanArchetype } from "../articulated-placement/stateSpanArchetype";
import { skinnedArchetypePart } from "../model-assembly/skinnedArchetypePart";
import type { IQuadrupedBarrelBar } from "../quadruped-anatomy/IQuadrupedBarrelBar";
import { QUADRUPED_SKELETON_INDEX } from "../quadruped-anatomy/QUADRUPED_SKELETON_INDEX";
import { findQuadrupedBarrel } from "../quadruped-anatomy/findQuadrupedBarrel";
import { prepareOfQuadrupedSkeletonArchetype } from "../quadruped-anatomy/prepareOfQuadrupedSkeletonArchetype";
import { prepareQuadrupedRigOrder } from "../quadruped-anatomy/prepareQuadrupedRigOrder";
import type { QuadrupedRestFloorPartFloor } from "../quadruped-footing/QuadrupedRestFloorPartFloor";
import { preparePoseQuadrupedRestFloor } from "../quadruped-footing/preparePoseQuadrupedRestFloor";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import type { IPrepareQuadrupedPoseBinding } from "./IPrepareQuadrupedPoseBinding";
import type { IPrepareQuadrupedPosePosition } from "./IPrepareQuadrupedPosePosition";
import type { IPrepareQuadrupedPosePrepared } from "./IPrepareQuadrupedPosePrepared";
import type { IQuadrupedPosePlanPrepared } from "./IQuadrupedPosePlanPrepared";
import type { IQuadrupedPosePlanSample } from "./IQuadrupedPosePlanSample";
import type { IQuadrupedPosePlanState } from "./IQuadrupedPosePlanState";
import { QuadrupedPoseAngles } from "./QuadrupedPoseAngles";
import type { QuadrupedPosePlanGoals } from "./QuadrupedPosePlanGoals";
import type { QuadrupedPosePlanLowering } from "./QuadrupedPosePlanLowering";
import { betweenQuadrupedRigDelta } from "./betweenQuadrupedRigDelta";
import { emitApplyQuadrupedCarrierPose } from "./emitApplyQuadrupedCarrierPose";
import { endpointPrepareQuadrupedPose } from "./endpointPrepareQuadrupedPose";
import { moveQuadrupedRigDelta } from "./moveQuadrupedRigDelta";

/**
 * Build the owned rig, source, floor and achieved output operations.
 */
export function prepareQuadrupedPose<Id extends string, Dimension extends string>(
  animal: AutoMovieArchetype<Id, Dimension>,
  parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
  contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
): IQuadrupedPosePlanPrepared<Id, Dimension>;

export function prepareQuadrupedPose<Id extends string, Dimension extends string>(
  animal: AutoMovieArchetype<Id, Dimension>,
  parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
  contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
  ride: true,
): IPrepareQuadrupedPosePrepared<Id, Dimension>;

export function prepareQuadrupedPose<Id extends string, Dimension extends string>(
  animal: AutoMovieArchetype<Id, Dimension>,
  parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
  contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
  ride?: true,
):
  | IQuadrupedPosePlanPrepared<Id, Dimension>
  | IPrepareQuadrupedPosePrepared<Id, Dimension> {
  const validation: ReturnType<typeof AutoMovieEngineModelValidation.validateModel> =
    AutoMovieEngineModelValidation.validateModel({
      model: animal,
    });
  if (!validation.success)
    throw new RangeError(
      `Quadruped pose requires an admitted model: ${validation.errors
        .slice(0, 3)
        .map(
          (violation: IAutoMovieConstraintError): string =>
            `${violation.path} ${violation.expected}`,
        )
        .join("; ")}`,
    );
  const rig: IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone> =
    prepareOfQuadrupedSkeletonArchetype(animal)(animal);
  const reader: IAutoMovieArticulatedRigReader<AutoMovieArchetypeQuadrupedBody.Bone> =
    AutoMovieEngineKinematics.prepareArticulatedRig(rig);
  const whole: IAutoMovieArticulatedRigReader.IDemand = reader.demand();
  // The reader lists its links in its own order; the neutral frames are at the skeleton's places.
  const neutral: readonly (IAutoMovieTransform | undefined)[] =
    prepareQuadrupedRigOrder(reader.bones).skeleton(whole.read());
  const partCarriers: readonly (
    | AutoMovieArchetypeQuadrupedBody.Bone
    | undefined
  )[] = [...parts];
  const contactCarriers: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = [
    ...contacts,
  ];

  // Neutral emission admits all carrier bindings and makes a private
  // source geometry/frame snapshot before any caller-owned data can change.
  const source: AutoMovieArchetype<Id, Dimension> =
    emitApplyQuadrupedCarrierPose(
      animal,
      neutral,
      neutral,
      partCarriers,
      contactCarriers,
    );
  const bindings: readonly IPrepareQuadrupedPoseBinding[] = source.parts.map(
    (part: IAutoMovieModelPart, place: number): IPrepareQuadrupedPoseBinding => {
      const bone: AutoMovieArchetypeQuadrupedBody.Bone | undefined =
        reader.bones.find(
          (each: AutoMovieArchetypeQuadrupedBody.Bone): boolean =>
            each === part.id,
        ) ?? partCarriers[place];
      if (bone === undefined && !skinnedArchetypePart(part))
        throw new RangeError(`Missing quadruped carrier for ${part.id}`);
      return { part, bone };
    },
  );
  const limbParts: ReadonlySet<string> = new Set(
    AutoMovieArchetypeQuadrupedBody.LIMBS.flatMap(
      (
        limb: AutoMovieArchetypeQuadrupedBody.Limb,
      ): AutoMovieArchetypeQuadrupedBody.Bone[] => [
        ...AutoMovieArchetypeQuadrupedBody.BONES[limb],
      ],
    ),
  );
  const spans: readonly AutoMovieArchetypeSpan.ISpan[] = source.spans;
  const lay =
    spans.length === 0
      ? undefined
      : readArchetypeOperation(
          prepareResolveArchetypeSpanParts(
            source.archetype,
            spans,
            source.parts,
          ),
        );
  const selected: readonly IPrepareQuadrupedPoseBinding[] =
    spans.length === 0
      ? bindings.filter(
          (binding: IPrepareQuadrupedPoseBinding): boolean => !limbParts.has(binding.part.id),
        )
      : bindings;
  const spanPartIndices: Map<string, number> = new Map();
  const spanAffordanceIndices: Map<string, number> = new Map();
  if (spans.length !== 0) {
    for (let i: number = 0; i < selected.length; ++i)
      spanPartIndices.set(selected[i]!.part.id, i);
    for (let i: number = 0; i < source.affordances.length; ++i)
      spanAffordanceIndices.set(source.affordances[i]!.id, i);
  }
  const body: readonly number[] = selected.flatMap(
    (binding: IPrepareQuadrupedPoseBinding, index: number): number[] =>
      limbParts.has(binding.part.id) ? [] : [index],
  );
  const bodyFloors: readonly QuadrupedRestFloorPartFloor[] = preparePoseQuadrupedRestFloor(
    source,
    body.map((index: number): IAutoMovieModelPart => selected[index]!.part),
  );
  const spanIds: ReadonlySet<string> = new Set(
    spans.map((span: AutoMovieArchetypeSpan.ISpan): string => span.id),
  );
  const uprightOrigin: IAutoMovieTransform = AutoMovieArchetypeFrame.upright({
    x: 0,
    y: 0,
    z: 0,
  });
  const bodyMeta: readonly {
    readonly binding: IPrepareQuadrupedPoseBinding;
    readonly slot: number | undefined;
    readonly isSpan: boolean;
    readonly neutralFloor: number;
  }[] = body.map((place: number, index: number) => {
    const binding: IPrepareQuadrupedPoseBinding = selected[place]!;
    return {
      binding,
      slot: binding.bone === undefined
        ? undefined
        : QUADRUPED_SKELETON_INDEX[binding.bone],
      isSpan: spanIds.has(binding.part.id),
      neutralFloor: bodyFloors[index]!(binding.part, binding.part.transform),
    };
  });
  const lengths: number[] = [];
  for (const bone of reader.bones) {
    const barrel: IQuadrupedBarrelBar | undefined = findQuadrupedBarrel(
      source,
      bone,
    );
    if (barrel !== undefined) {
      lengths[QUADRUPED_SKELETON_INDEX[bone]] = barrel.length;
      continue;
    }
    const part: IAutoMovieModelPart | undefined = source.parts.find(
      (each: IAutoMovieModelPart): boolean => each.id === bone,
    );
    if (
      part?.geometry.type !== "primitive" ||
      (part.geometry.shape.type !== "cylinder" &&
        part.geometry.shape.type !== "capsule" &&
        part.geometry.shape.type !== "box")
    )
      throw new RangeError(
        `Quadruped ${bone} is not actual rigid bar geometry`,
      );
    lengths[QUADRUPED_SKELETON_INDEX[bone]] = part.geometry.shape.height;
  }
  const sourceScale: number = Math.max(
    1,
    ...lengths,
    ...neutral.flatMap((frame: IAutoMovieTransform | undefined): number[] =>
      frame === undefined ? [] : [AutoMovieEngineVector3.length(frame.translation)],
    ),
  );
  for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
    const chain: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
      AutoMovieArchetypeQuadrupedBody.BONES[limb];
    for (let index: number = 0; index < chain.length - 1; index++) {
      const bone: AutoMovieArchetypeQuadrupedBody.Bone = chain[index]!;
      const gap: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          endpointPrepareQuadrupedPose(
            neutral[QUADRUPED_SKELETON_INDEX[bone]]!,
            lengths[QUADRUPED_SKELETON_INDEX[bone]]!,
          ),
          neutral[QUADRUPED_SKELETON_INDEX[chain[index + 1]!]]!.translation,
        ),
      );
      if (gap > 256 * Number.EPSILON * sourceScale)
        throw new RangeError(
          `Quadruped neutral ${bone} misses its child joint by ${gap} m`,
        );
    }
  }
  const lower: QuadrupedPosePlanLowering = QuadrupedPoseAngles(rig, reader);
  if (ride === undefined) return { read, bodyFloor, sample };
  return { read, bodyFloor, sample, position, rig };

  /**
   * Preview current parent frames with the same source and axial lowering as
   * sampling.
   */
  function read(
    root?: IAutoMovieTransform,
    axial?: QuadrupedPosePlanGoals,
  ): IQuadrupedPosePlanState {
    return lower(root, undefined, axial);
  }

  /**
   * Exact current body/accessory support reuses TRS and span owners, never
   * another model sample.
   */
  function bodyFloor(
    frames: readonly (IAutoMovieTransform | undefined)[],
  ): number {
    const deltas: readonly (AutoMovieArchetypeFrame.IMotion | undefined)[] =
      betweenQuadrupedRigDelta(neutral, frames);
    if (lay === undefined) {
      let lowest: number = Infinity;
      for (let index: number = 0; index < bodyMeta.length; ++index) {
        const meta = bodyMeta[index]!;
        let value: number;
        if (meta.slot === undefined) {
          value = meta.neutralFloor;
        } else {
          const oldF: IAutoMovieTransform = neutral[meta.slot]!;
          const nowF: IAutoMovieTransform = frames[meta.slot]!;
          if (
            oldF.rotation.x === nowF.rotation.x &&
            oldF.rotation.y === nowF.rotation.y &&
            oldF.rotation.z === nowF.rotation.z &&
            oldF.rotation.w === nowF.rotation.w
          ) {
            value = meta.neutralFloor + (nowF.translation.y - oldF.translation.y);
          } else {
            const moved: IAutoMovieTransform = moveQuadrupedRigDelta(
              meta.binding.part.transform ?? uprightOrigin,
              meta.binding.bone,
              deltas,
              meta.binding.part.id,
            );
            value = bodyFloors[index]!(meta.binding.part, moved);
          }
        }
        if (value < lowest) lowest = value;
      }
      if (lowest === Infinity)
        throw new RangeError(
          "Quadruped body floor requires actual non-limb solids",
        );
      return lowest;
    }
    let current: IAutoMovieModelPart[] = selected.map(
      (binding: IPrepareQuadrupedPoseBinding): IAutoMovieModelPart => {
        if (binding.bone === undefined) return binding.part;
        const slot: number = QUADRUPED_SKELETON_INDEX[binding.bone];
        const delta: AutoMovieArchetypeFrame.IMotion | undefined = deltas[slot];
        if (
          delta !== undefined &&
          binding.part.transform !== null &&
          delta.rotation.x === 0 &&
          delta.rotation.y === 0 &&
          delta.rotation.z === 0 &&
          delta.rotation.w === 1 &&
          delta.translation.x === 0 &&
          delta.translation.y === 0 &&
          delta.translation.z === 0
        )
          return binding.part;
        return {
          ...binding.part,
          transform: moveQuadrupedRigDelta(
            binding.part.transform ?? uprightOrigin,
            binding.bone,
            deltas,
            binding.part.id,
          ),
        };
      },
    );
    const affordances: IAutoMovieAffordance[] = source.affordances.map(
      (contact: IAutoMovieAffordance, place: number): IAutoMovieAffordance => {
        const bone: AutoMovieArchetypeQuadrupedBody.Bone = contactCarriers[place]!;
        const delta: AutoMovieArchetypeFrame.IMotion | undefined =
          deltas[QUADRUPED_SKELETON_INDEX[bone]];
        if (
          delta !== undefined &&
          delta.rotation.x === 0 &&
          delta.rotation.y === 0 &&
          delta.rotation.z === 0 &&
          delta.rotation.w === 1 &&
          delta.translation.x === 0 &&
          delta.translation.y === 0 &&
          delta.translation.z === 0
        )
          return contact;
        return {
          ...contact,
          frame: moveQuadrupedRigDelta(
            contact.frame,
            bone,
            deltas,
            contact.id,
          ),
        };
      },
    );
    current = readArchetypeOperation(lay(
      current,
      (
        span: AutoMovieArchetypeSpan.ISpan,
        parts: readonly IAutoMovieModelPart[],
      ) => stateSpanArchetype(
        source.archetype,
        span,
        parts,
        affordances,
        spanPartIndices,
        spanAffordanceIndices,
      ),
    )).parts;
    let lowest: number = Infinity;
    for (let index: number = 0; index < body.length; ++index) {
      const meta = bodyMeta[index]!;
      let value: number;
      if (!meta.isSpan && meta.slot !== undefined) {
        const oldF: IAutoMovieTransform = neutral[meta.slot]!;
        const nowF: IAutoMovieTransform = frames[meta.slot]!;
        if (
          oldF.rotation.x === nowF.rotation.x &&
          oldF.rotation.y === nowF.rotation.y &&
          oldF.rotation.z === nowF.rotation.z &&
          oldF.rotation.w === nowF.rotation.w
        ) {
          value = meta.neutralFloor + (nowF.translation.y - oldF.translation.y);
        } else {
          const part: IAutoMovieModelPart = current[body[index]!]!;
          value = bodyFloors[index]!(part, part.transform);
        }
      } else {
        const part: IAutoMovieModelPart = current[body[index]!]!;
        value = bodyFloors[index]!(part, part.transform);
      }
      if (value < lowest) lowest = value;
    }
    if (lowest === Infinity)
      throw new RangeError(
        "Quadruped body floor requires actual non-limb solids",
      );
    return lowest;
  }

  /**
   * Emit the admitted limbs and root as a fresh archetype.
   */
  function sample(
    limbs: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
    >,
    root?: IAutoMovieTransform,
    axial?: QuadrupedPosePlanGoals,
  ): IQuadrupedPosePlanSample<Id, Dimension> {
    const posed: ReturnType<typeof position> = position(limbs, root, axial);
    return { animal: posed.emit(), joints: posed.joints, frames: posed.frames };
  }

  /**
   * Complete FK must realize every supplied chain before model emission.
   */
  function position(
    limbs: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
    >,
    root?: IAutoMovieTransform,
    axial?: QuadrupedPosePlanGoals,
  ): IPrepareQuadrupedPosePosition<Id, Dimension> {
    const state: IQuadrupedPosePlanState = lower(root, limbs, axial);
    let scale: number = sourceScale;
    for (let i: number = 0; i < state.frames.length; ++i) {
      const frame: IAutoMovieTransform | undefined = state.frames[i];
      if (frame !== undefined) {
        const len: number = AutoMovieEngineVector3.length(frame.translation);
        if (len > scale) scale = len;
      }
    }
    for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
      const points: readonly IAutoMovieVector3[] = limbs[limb];
      for (let i: number = 0; i < points.length; ++i) {
        const len: number = AutoMovieEngineVector3.length(points[i]!);
        if (len > scale) scale = len;
      }
    }

    // Fixed graph depth and rigid/circle arithmetic accumulate binary64 error.
    // This is the existing rest observation's coordinate-scaled budget; a
    // physical gap, changed source length or relocated root is not a tolerance.
    const roundoff: number = 256 * Number.EPSILON * scale;
    for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
      const points: readonly IAutoMovieVector3[] = limbs[limb];
      const chain: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
        AutoMovieArchetypeQuadrupedBody.BONES[limb];
      for (let index: number = 0; index < chain.length; index++) {
        const bone: AutoMovieArchetypeQuadrupedBody.Bone = chain[index]!;
        const frame: IAutoMovieTransform = state.frames[QUADRUPED_SKELETON_INDEX[bone]]!;
        const originError: number = AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(frame.translation, points[index]!),
        );
        const endError: number = AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(
            endpointPrepareQuadrupedPose(
              frame,
              lengths[QUADRUPED_SKELETON_INDEX[bone]]!,
            ),
            points[index + 1]!,
          ),
        );
        if (originError > roundoff || endError > roundoff)
          throw new RangeError(
            `Quadruped ${bone} cannot close its actual chain: origin ${originError} m, endpoint ${endError} m`,
          );
      }
    }
    return {
      ...state,
      emit: (): AutoMovieArchetype<Id, Dimension> =>
        emitApplyQuadrupedCarrierPose(
          source,
          neutral,
          state.frames,
          partCarriers,
          contactCarriers,
        ),
    };
  }
}
