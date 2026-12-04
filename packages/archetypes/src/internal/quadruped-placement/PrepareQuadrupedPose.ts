import {
  AutoMovieEngineKinematics,
  AutoMovieEngineModelValidation,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
  IAutoMovieConstraintViolation,
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import { prepareResolveArchetypeSpanParts } from "../articulated-placement/prepareResolveArchetypeSpanParts";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import { QuadrupedBarrel } from "../quadruped-anatomy/QuadrupedBarrel";
import { QuadrupedPoseAngles } from "./QuadrupedPoseAngles";
import type { QuadrupedPosePlan } from "./QuadrupedPosePlan";
import { QuadrupedRestFloor } from "../quadruped-footing/QuadrupedRestFloor";
import { QuadrupedRigDelta } from "./QuadrupedRigDelta";

/*
 * The private ride owner's achieved-geometry emission surface.
 */
export namespace PrepareQuadrupedPose {
  /*
   * Prepare one animal for shared solved-world-chain pose emission.
   * Parameter animal: Source geometry and original contact identities; never
   * changed.
   * Parameter parts: Carrier of every non-bone part.
   * Parameter contacts: Carrier of every source affordance.
   * Returns: Reusable root/axial preview, exact non-limb floor support and
   * complete-limb sampling.
   * For invalid models, non-rigid frames, incomplete
   * carriers, broken neutral chains or a current solved chain the source
   * cannot close.
   */
  export function ordinary<Id extends string, D extends string>(
    animal: AutoMovieArchetype<Id, D>,
    parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
    contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
  ): QuadrupedPosePlan.IPrepared<Id, D> {
    return prepare(animal, parts, contacts);
  }

  /*
   * Prepare the same pose with the private native ride emission surface.
   */
  export function ride<Id extends string, D extends string>(
    animal: AutoMovieArchetype<Id, D>,
    parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
    contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
  ): IPrepared<Id, D> {
    return prepare(animal, parts, contacts, true);
  }

  /*
   * The internal ride reader adds achieved geometry to ordinary public
   * preparation.
   */
  export interface IPrepared<
    Id extends string,
    Dimension extends string,
  > extends QuadrupedPosePlan.IPrepared<Id, Dimension> {
    /*
     * Admit exact achieved geometry for independent emission by its owning
     * operation.
     */
    position(
      limbs: Readonly<
        Record<
          AutoMovieArchetypeQuadrupedBody.Limb,
          readonly IAutoMovieVector3[]
        >
      >,
      root?: IAutoMovieTransform,
      axial?: QuadrupedPosePlan.Goals,
    ): IPosition<Id, Dimension>;
  }

  /*
   * Achieved joint geometry that can emit a fresh model on demand.
   */
  export interface IPosition<
    Id extends string,
    Dimension extends string,
  >
    extends QuadrupedPosePlan.IState {
    /*
     * Apply admitted frames to parts and contacts in a fresh model.
     */
    emit(): AutoMovieArchetype<Id, Dimension>;
  }
}

/*
 * Build the owned rig, source, floor and achieved output operations.
 */
function prepare<Id extends string, Dimension extends string>(
  animal: AutoMovieArchetype<Id, Dimension>,
  parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
  contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
): QuadrupedPosePlan.IPrepared<Id, Dimension>;
function prepare<Id extends string, Dimension extends string>(
  animal: AutoMovieArchetype<Id, Dimension>,
  parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
  contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
  ride: true,
): PrepareQuadrupedPose.IPrepared<Id, Dimension>;
function prepare<Id extends string, Dimension extends string>(
  animal: AutoMovieArchetype<Id, Dimension>,
  parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
  contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
  ride?: true,
):
  | QuadrupedPosePlan.IPrepared<Id, Dimension>
  | PrepareQuadrupedPose.IPrepared<Id, Dimension> {
  const validation: ReturnType<typeof AutoMovieEngineModelValidation.validateModel> =
    AutoMovieEngineModelValidation.validateModel({
      model: animal,
    });
  if (!validation.success)
    throw new RangeError(
      `Quadruped pose requires an admitted model: ${validation.violations
        .slice(0, 3)
        .map(
          (violation: IAutoMovieConstraintViolation): string =>
            `${violation.path} ${violation.expected}`,
        )
        .join("; ")}`,
    );
  const rig: IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone> =
    AutoMovieArchetypeQuadrupedSkeleton.prepareOf(animal)(animal);
  const reader: IAutoMovieArticulatedRigReader<AutoMovieArchetypeQuadrupedBody.Bone> =
    AutoMovieEngineKinematics.prepareArticulatedRig(rig);
  const whole: IAutoMovieArticulatedRigReader.IDemand = reader.demand();
  const neutral: readonly (IAutoMovieTransform | undefined)[] = whole.read();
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
    AutoMovieArchetypeQuadrupedSkeleton.apply(
      animal,
      neutral,
      neutral,
      partCarriers,
      contactCarriers,
    );
  const bindings: readonly IBinding[] = source.parts.map(
    (part: IAutoMovieModelPart, place: number): IBinding => {
      const bone: AutoMovieArchetypeQuadrupedBody.Bone | undefined =
        reader.bones.find(
          (each: AutoMovieArchetypeQuadrupedBody.Bone): boolean =>
            each === part.id,
        ) ?? partCarriers[place];
      if (bone === undefined)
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
  const lay: ReturnType<typeof prepareResolveArchetypeSpanParts> | undefined =
    spans.length === 0
      ? undefined
      : prepareResolveArchetypeSpanParts(source.archetype, spans, source.parts);
  const selected: readonly IBinding[] =
    spans.length === 0
      ? bindings.filter(
          (binding: IBinding): boolean => !limbParts.has(binding.part.id),
        )
      : bindings;
  const body: readonly number[] = selected.flatMap(
    (binding: IBinding, index: number): number[] =>
      limbParts.has(binding.part.id) ? [] : [index],
  );
  const bodyFloors: readonly QuadrupedRestFloor.PartFloor[] = QuadrupedRestFloor.preparePose(
    source,
    body.map((index: number): IAutoMovieModelPart => selected[index]!.part),
  );
  const lengths: number[] = [];
  for (const bone of reader.bones) {
    const barrel: QuadrupedBarrel.IBar | undefined = QuadrupedBarrel.find(
      source,
      bone,
    );
    if (barrel !== undefined) {
      lengths[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]] = barrel.length;
      continue;
    }
    const part: IAutoMovieModelPart | undefined = source.parts.find(
      (each: IAutoMovieModelPart): boolean => each.id === bone,
    );
    if (
      part?.geometry.type !== "primitive" ||
      (part.geometry.shape.type !== "cylinder" &&
        part.geometry.shape.type !== "capsule")
    )
      throw new RangeError(
        `Quadruped ${bone} is not actual rigid bar geometry`,
      );
    lengths[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]] = part.geometry.shape.height;
  }
  const sourceScale: number = Math.max(
    1,
    ...lengths,
    ...neutral.map((frame: IAutoMovieTransform | undefined): number =>
      magnitude(frame!.translation),
    ),
  );
  for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
    const chain: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
      AutoMovieArchetypeQuadrupedBody.BONES[limb];
    for (let index: number = 0; index < chain.length - 1; index++) {
      const bone: AutoMovieArchetypeQuadrupedBody.Bone = chain[index]!;
      const gap: number = magnitude(
        AutoMovieEngineVector3.subtract(
          endpoint(
            neutral[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]]!,
            lengths[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]]!,
          ),
          neutral[AutoMovieArchetypeQuadrupedSkeleton.INDEX[chain[index + 1]!]]!.translation,
        ),
      );
      if (gap > 256 * Number.EPSILON * sourceScale)
        throw new RangeError(
          `Quadruped neutral ${bone} misses its child joint by ${gap} m`,
        );
    }
  }
  const lower: QuadrupedPosePlan.Lowering = QuadrupedPoseAngles(rig, reader);
  if (ride === undefined) return { read, bodyFloor, sample };
  return { read, bodyFloor, sample, position };

  /*
   * Preview current parent frames with the same source and axial lowering as
   * sampling.
   */
  function read(
    root?: IAutoMovieTransform,
    axial?: QuadrupedPosePlan.Goals,
  ): QuadrupedPosePlan.IState {
    return lower(root, undefined, axial);
  }

  /*
   * Exact current body/accessory support reuses TRS and span owners, never
   * another model sample.
   */
  function bodyFloor(
    frames: readonly (IAutoMovieTransform | undefined)[],
  ): number {
    const deltas: readonly (AutoMovieArchetypeFrame.IMotion | undefined)[] =
      QuadrupedRigDelta.between(neutral, frames);
    let current: IAutoMovieModelPart[] = selected.map(
      (binding: IBinding): IAutoMovieModelPart => ({
        ...binding.part,
        transform: QuadrupedRigDelta.move(
          binding.part.transform ??
            AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 }),
          binding.bone,
          deltas,
          binding.part.id,
        ),
      }),
    );
    if (lay !== undefined) {
      const affordances: IAutoMovieAffordance[] = source.affordances.map(
        (contact: IAutoMovieAffordance, place: number): IAutoMovieAffordance => ({
          ...contact,
          frame: QuadrupedRigDelta.move(
            contact.frame,
            contactCarriers[place]!,
            deltas,
            contact.id,
          ),
        }),
      );
      current = lay(
        current,
        (
          span: AutoMovieArchetypeSpan.ISpan,
          parts: readonly IAutoMovieModelPart[],
        ): AutoMovieArchetypeSpan.IState =>
          AutoMovieArchetypeSpan.state(source.archetype, span, parts, affordances),
      ).parts;
    }
    let lowest: number = Infinity;
    for (const [index, place] of body.entries()) {
      const part: IAutoMovieModelPart = current[place]!;
      lowest = Math.min(lowest, bodyFloors[index]!(part, part.transform));
    }
    if (lowest === Infinity)
      throw new RangeError(
        "Quadruped body floor requires actual non-limb solids",
      );
    return lowest;
  }

  /*
   * Emit the admitted limbs and root as a fresh archetype.
   */
  function sample(
    limbs: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
    >,
    root?: IAutoMovieTransform,
    axial?: QuadrupedPosePlan.Goals,
  ): QuadrupedPosePlan.ISample<Id, Dimension> {
    const posed: ReturnType<typeof position> = position(limbs, root, axial);
    return { animal: posed.emit(), joints: posed.joints, frames: posed.frames };
  }

  /*
   * Complete FK must realize every supplied chain before model emission.
   */
  function position(
    limbs: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
    >,
    root?: IAutoMovieTransform,
    axial?: QuadrupedPosePlan.Goals,
  ): PrepareQuadrupedPose.IPosition<Id, Dimension> {
    const state: QuadrupedPosePlan.IState = lower(root, limbs, axial);
    const scale: number = Math.max(
      sourceScale,
      ...state.frames.map(
        (frame: IAutoMovieTransform | undefined): number =>
          magnitude(frame!.translation),
      ),
      ...AutoMovieArchetypeQuadrupedBody.LIMBS.flatMap(
        (limb: AutoMovieArchetypeQuadrupedBody.Limb): number[] =>
          limbs[limb].map((point: IAutoMovieVector3): number =>
            magnitude(point),
          ),
      ),
    );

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
        const frame: IAutoMovieTransform = state.frames[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]]!;
        const originError: number = magnitude(
          AutoMovieEngineVector3.subtract(frame.translation, points[index]!),
        );
        const endError: number = magnitude(
          AutoMovieEngineVector3.subtract(
            endpoint(
              frame,
              lengths[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]]!,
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
        AutoMovieArchetypeQuadrupedSkeleton.apply(
          source,
          neutral,
          state.frames,
          partCarriers,
          contactCarriers,
        ),
    };
  }
}

/*
 * A bone frame sits at its upper joint and its bar runs along local +Y.
 */
function endpoint(
  frame: IAutoMovieTransform,
  length: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.translation,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: length,
      z: 0,
    }),
  );
}

/*
 * Hypot preserves a finite representable coordinate norm without squaring huge
 * components first.
 */
function magnitude(point: IAutoMovieVector3): number {
  return Math.hypot(point.x, point.y, point.z);
}

/*
 * A private part and its already admitted explicit carrier.
 */
interface IBinding {
  /*
   * Private geometry/frame snapshot; never returned or mutated by support
   * queries.
   */
  part: IAutoMovieModelPart;

  /*
   * Bone whose rigid delta carries this part.
   */
  bone: AutoMovieArchetypeQuadrupedBody.Bone;
}
