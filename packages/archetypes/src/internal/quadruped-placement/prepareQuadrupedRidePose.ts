import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieAngleRange,
  IAutoMovieArticulatedRig,
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IQuadrupedForeSolution } from "../quadruped-anatomy/IQuadrupedForeSolution";
import type { IQuadrupedLimbFold } from "../quadruped-anatomy/IQuadrupedLimbFold";
import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import type { IQuadrupedLimbRange } from "../quadruped-anatomy/IQuadrupedLimbRange";
import type { IQuadrupedPelvisHip } from "../quadruped-anatomy/IQuadrupedPelvisHip";
import type { IQuadrupedRootRangeConstraint } from "../quadruped-anatomy/IQuadrupedRootRangeConstraint";
import type { IQuadrupedRootRangeRelaxed } from "../quadruped-anatomy/IQuadrupedRootRangeRelaxed";
import type { IQuadrupedScapulaJoint } from "../quadruped-anatomy/IQuadrupedScapulaJoint";
import { QUADRUPED_PELVIS_BONE } from "../quadruped-anatomy/QUADRUPED_PELVIS_BONE";
import { QUADRUPED_SCAPULA_BONES } from "../quadruped-anatomy/QUADRUPED_SCAPULA_BONES";
import { QUADRUPED_SKELETON_INDEX } from "../quadruped-anatomy/QUADRUPED_SKELETON_INDEX";
import type { QuadrupedScapulaBone } from "../quadruped-anatomy/QuadrupedScapulaBone";
import { glenoidQuadrupedScapula } from "../quadruped-anatomy/glenoidQuadrupedScapula";
import { leastQuadrupedScapula } from "../quadruped-anatomy/leastQuadrupedScapula";
import type { readQuadrupedJoints } from "../quadruped-anatomy/readQuadrupedJoints";
import { relaxQuadrupedRootRange } from "../quadruped-anatomy/relaxQuadrupedRootRange";
import { solveQuadrupedForeAttachment } from "../quadruped-anatomy/solveQuadrupedForeAttachment";
import { turnQuadrupedPelvis } from "../quadruped-anatomy/turnQuadrupedPelvis";
import { prepareQuadrupedRestFloor as quadrupedRestFloorPrepare } from "../quadruped-footing/prepareQuadrupedRestFloor";
import type { IPrepareQuadrupedPosePrepared } from "./IPrepareQuadrupedPosePrepared";
import type { IQuadrupedPosePlanState } from "./IQuadrupedPosePlanState";
import type { IQuadrupedRidePoseGoal } from "./IQuadrupedRidePoseGoal";
import type { IQuadrupedRidePosePrepared } from "./IQuadrupedRidePosePrepared";
import type { IQuadrupedRidePoseTypesCarried } from "./IQuadrupedRidePoseTypesCarried";
import type { IQuadrupedRidePoseTypesSettled } from "./IQuadrupedRidePoseTypesSettled";
import type { IQuadrupedRideTerminalEnd } from "./IQuadrupedRideTerminalEnd";
import { QUADRUPED_RIDE_POSE_TYPES_HINDS } from "./QUADRUPED_RIDE_POSE_TYPES_HINDS";
import type { QuadrupedPosePlanAxial } from "./QuadrupedPosePlanAxial";
import type { QuadrupedPosePlanGoal } from "./QuadrupedPosePlanGoal";
import type { QuadrupedPosePlanGoals } from "./QuadrupedPosePlanGoals";
import type { QuadrupedPosePlanMutableGoals } from "./QuadrupedPosePlanMutableGoals";
import type { QuadrupedRidePoseTypesTarget } from "./QuadrupedRidePoseTypesTarget";
import type { QuadrupedRidePoseTypesTargets } from "./QuadrupedRidePoseTypesTargets";
import type { QuadrupedRideTerminalBinding } from "./QuadrupedRideTerminalBinding";
import { betweenQuadrupedRigDelta } from "./betweenQuadrupedRigDelta";
import { chooseQuadrupedBodyRoot } from "./chooseQuadrupedBodyRoot";
import { moveQuadrupedRigDelta } from "./moveQuadrupedRigDelta";
import { ofQuadrupedCarriage } from "./ofQuadrupedCarriage";
import { ofQuadrupedRideTerminal } from "./ofQuadrupedRideTerminal";
import { prepareQuadrupedPose } from "./prepareQuadrupedPose";

/**
 * Prepare lengths, terminal solids, carrier policy and shared FK once.
 * @param animal The neutral model, never changed by preparation or sampling.
 * @param species Declared carriage selectors of this ride's producer.
 * @param source Admitted independent joints and attachments read from that
 * same model.
 * @returns A sampler retaining no caller-owned goal or returned-frame state.
 * @throws {RangeError} For unsupported terminal solids, malformed neutral
 * chains/carriers or physically incompatible current goals.
 */
export function prepareQuadrupedRidePose<Id extends string, Dimension extends string>(
  animal: AutoMovieArchetype<Id, Dimension>,
  species: AutoMovieArchetypeQuadruped.ISpecies,
  source: ReturnType<typeof readQuadrupedJoints>,
): IQuadrupedRidePosePrepared<Id, Dimension> {
  const bindings: ReturnType<typeof ofQuadrupedCarriage> =
    ofQuadrupedCarriage(animal, species);
  const pose: IPrepareQuadrupedPosePrepared<Id, Dimension> =
    prepareQuadrupedPose(animal, bindings.parts, bindings.contacts, true);
  const neutral: IQuadrupedPosePlanState = pose.read();
  const humerus: ReadonlyMap<QuadrupedScapulaBone, IAutoMovieAngleRange> =
    new Map(
      (["leftFore", "rightFore"] as const).flatMap(
        (limb: "leftFore" | "rightFore"): [QuadrupedScapulaBone, IAutoMovieAngleRange][] => {
          const limit: IAutoMovieAngleRange | undefined = flexion(
            AutoMovieArchetypeQuadrupedBody.BONES[limb][0],
          );
          return limit === undefined ? [] : [[QUADRUPED_SCAPULA_BONES[limb], limit]];
        },
      ),
    );
  const uppers: Readonly<Record<QuadrupedScapulaBone, IAutoMovieVector3>> = {
    leftForeScapula: AutoMovieEngineVector3.subtract(
      source.limbs.leftFore[1]!, source.limbs.leftFore[0]!,
    ),
    rightForeScapula: AutoMovieEngineVector3.subtract(
      source.limbs.rightFore[1]!, source.limbs.rightFore[0]!,
    ),
  };
  const pitch = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 1,
    y: 0,
    z: 0,
  });
  function end(
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
  ): QuadrupedRideTerminalBinding {
    // The elbow's or stifle's declared flexion bounds the limb's reach band.
    return ofQuadrupedRideTerminal(
      limb,
      source.limbs[limb],
      animal.parts.find(
        (part: IAutoMovieModelPart): boolean =>
          part.id === AutoMovieArchetypeQuadrupedBody.BONES[limb][3],
      ),
      flexion(AutoMovieArchetypeQuadrupedBody.BONES[limb][1]),
    );
  }
  /** The authored clinical range used by a mounted limb's solver. */
  function flexion(bone: AutoMovieArchetypeQuadrupedBody.Bone): IAutoMovieAngleRange | undefined {
    const joint: IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone>["bones"][number]["joint"] | undefined =
      pose.rig.bones.find(
        (each: IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone>["bones"][number]): boolean => each.bone === bone,
      )?.joint;
    return joint?.type === "spherical" && joint.limit.type === "clinical"
      ? joint.limit.constraint.flexion ?? undefined
      : undefined;
  }
  const ends: Readonly<
    Record<
      AutoMovieArchetypeQuadrupedBody.Limb,
      QuadrupedRideTerminalBinding
    >
  > = {
    leftFore: end("leftFore"),
    rightFore: end("rightFore"),
    leftHind: end("leftHind"),
    rightHind: end("rightHind"),
  };
  const sourceScale: number = Math.max(
    1,
    ...AutoMovieArchetypeQuadrupedBody.LIMBS.flatMap(
      (limb: AutoMovieArchetypeQuadrupedBody.Limb): number[] =>
        source.limbs[limb].flatMap((point: IAutoMovieVector3): number[] => [
          Math.abs(point.x),
          Math.abs(point.y),
          Math.abs(point.z),
        ]),
    ),
  );
  const limbBones: readonly string[] =
    AutoMovieArchetypeQuadrupedBody.LIMBS.flatMap(
      (
        limb: AutoMovieArchetypeQuadrupedBody.Limb,
      ): AutoMovieArchetypeQuadrupedBody.Bone[] => [
        ...AutoMovieArchetypeQuadrupedBody.BONES[limb],
      ],
    );
  // The limb bars' places among the parts, which every emitted model keeps in order.
  const limbFloors = animal.parts.flatMap((part, place) =>
    limbBones.includes(part.id)
      ? [{ place, lowest: quadrupedRestFloorPrepare(part) }]
      : [],
  );

  // The contacts a body bone carries, which the root, the pelvis and the
  // axial goals place alone: not one a limb or a shoulder blade carries,
  // whose chain only the full sample solves, nor the grip a held line turns.
  const blades: readonly string[] = Object.values(QUADRUPED_SCAPULA_BONES);
  const held: readonly string[] = animal.spans.flatMap(
    (span: AutoMovieArchetypeSpan.ISpan): string[] =>
      [span.from, span.to].flatMap(
        (end: AutoMovieArchetypeSpan.IEnd): string[] =>
          end.affordance !== undefined && end.overhang !== undefined
            ? [end.affordance]
            : [],
      ),
  );
  const carried: readonly IQuadrupedRidePoseTypesCarried[] = animal.affordances.flatMap(
    (contact: IAutoMovieAffordance, place: number): IQuadrupedRidePoseTypesCarried[] => {
      const bone: AutoMovieArchetypeQuadrupedBody.Bone =
        bindings.contacts[place]!;
      return limbBones.includes(bone) ||
        blades.includes(bone) ||
        held.includes(contact.id)
        ? []
        : [{ id: contact.id, bone, frame: contact.frame }];
    },
  );
  return { sample, frame, quarters };

  /**
   * The root range four goals admit under one nod, before any chain is
   * solved: the axial goals, the previewed frames, each limb's target and its
   * root constraint relaxed against the body's floor, and how the pelvis and
   * an axial bar turn.
   */
  function settle(
    goals: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRidePoseGoal>>,
    nod: number,
  ): IQuadrupedRidePoseTypesSettled {
    const axial: QuadrupedPosePlanGoals = {
      neck: {
        kind: "rotation",
        rotation: AutoMovieEngineQuaternion.multiply(
          pitch(nod),
          neutral.frames[QUADRUPED_SKELETON_INDEX.neck]!
            .rotation,
        ),
      },
    };
    const preview: IQuadrupedPosePlanState = pose.read(undefined, axial);
    const targets: QuadrupedRidePoseTypesTargets = {
      leftFore: target("leftFore"),
      rightFore: target("rightFore"),
      leftHind: target("leftHind"),
      rightHind: target("rightHind"),
    };
    const constraints: Readonly<
      Record<
        AutoMovieArchetypeQuadrupedBody.Limb,
        IQuadrupedRootRangeConstraint
      >
    > = {
      leftFore: targets.leftFore.constraint,
      rightFore: targets.rightFore.constraint,
      leftHind: targets.leftHind.constraint,
      rightHind: targets.rightHind.constraint,
    };
    // Spans and any old source effects remain live on every call. Only the
    // geometry following this floor observation can share exact work.
    const floor: number = -pose.bodyFloor(preview.frames);
    const coordinateScale: number = Math.max(
      sourceScale,
      ...AutoMovieArchetypeQuadrupedBody.LIMBS.flatMap(
        (limb: AutoMovieArchetypeQuadrupedBody.Limb): number[] => [
          Math.abs(targets[limb].endpoint.x),
          Math.abs(targets[limb].endpoint.y),
          Math.abs(targets[limb].endpoint.z),
        ],
      ),
    );
    // A swinging limb unfolds only as far as the common root requires, keeping twice the root chooser's roundoff erosion of reach.
    const settled: IQuadrupedRootRangeRelaxed = relaxQuadrupedRootRange(
      constraints,
      floor,
      (
        limb: AutoMovieArchetypeQuadrupedBody.Limb,
        fold: number,
      ): IQuadrupedLimbRange => targets[limb].solver.range(fold),
      512 * Number.EPSILON * Math.max(1, coordinateScale, Math.abs(floor)),
    );
    for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
      const target: QuadrupedRidePoseTypesTarget = targets[limb];
      target.constraint = settled.constraints[limb];
      target.fold = target.constraint.fold ?? target.fold;
    }
    return {
      axial,
      preview,
      targets,
      floor,
      coordinateScale,
      range: settled.range,
      bar,
      pelvis,
    };

    /**
     * An axial bar's goal turned by an angle about model X from its previewed
     * direction.
     */
    function bar(
      bone: QuadrupedPosePlanAxial,
      angle: number,
    ): QuadrupedPosePlanGoal {
      const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        preview.frames[QUADRUPED_SKELETON_INDEX[bone]]!.rotation,
        { x: 0, y: 1, z: 0 },
      );
      return {
        kind: "direction",
        direction: {
          x: axis.x,
          y: axis.y * Math.cos(angle) - axis.z * Math.sin(angle),
          z: axis.y * Math.sin(angle) + axis.z * Math.cos(angle),
        },
      };
    }

    /**
     * The pelvis's turn at a root height: as far as the hind needing it most
     * requires.
     */
    function pelvis(height: number): number {
      return turnQuadrupedPelvis(
        QUADRUPED_RIDE_POSE_TYPES_HINDS.map(
          (
            limb: AutoMovieArchetypeQuadrupedBody.Limb,
          ): IQuadrupedPelvisHip => {
            const constraint: IQuadrupedRootRangeConstraint =
              targets[limb].constraint;
            return {
              joint: constraint.pelvis!,
              goal: constraint.goal,
              reach: constraint.reach,
            };
          },
        ),
        height,
        256 * Number.EPSILON * coordinateScale,
      );
    }
    /**
     * Convert one solid's lift to an exact endpoint/ankle target and its
     * constraint.
     */
    function target(
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
    ): QuadrupedRidePoseTypesTarget {
      const goal: IQuadrupedRidePoseGoal = goals[limb];
      if (goal.lift < 0)
        throw new RangeError(
          `The ${limb} footprint goal must have nonnegative lift`,
        );
      const attachment: IAutoMovieVector3 =
        preview.frames[
          QUADRUPED_SKELETON_INDEX[
            AutoMovieArchetypeQuadrupedBody.BONES[limb][0]!
          ]
        ]!.translation;
      const surface: AutoMovieArchetypeQuadrupedFooting.ISurface | undefined =
        goal.surface;
      const normal: IAutoMovieVector3 | undefined = surface?.normal;
      const support: IQuadrupedRideTerminalEnd = ends[limb](
        goal.orientation,
        goal.x !== undefined,
        normal,
      );
      const x: number = goal.x ?? attachment.x;
      const offset: number = goal.lift + support.clearance;
      let endpoint: IAutoMovieVector3 = { x, y: offset, z: goal.z };
      if (surface !== undefined) {
        const { normal, point } = surface;
        if (normal.y <= 0)
          throw new RangeError(`The ${limb} support plane faces down`);
        const run: number =
          normal.x * (x - point.x) + normal.z * (goal.z - point.z);
        endpoint = AutoMovieEngineVector3.addScaled(
          { x, y: point.y - run / normal.y, z: goal.z },
          normal,
          offset,
        );
      }
      const blade: QuadrupedScapulaBone | undefined =
        limb === "leftFore" || limb === "rightFore"
          ? QUADRUPED_SCAPULA_BONES[limb]
          : undefined;
      const result: IQuadrupedRootRangeConstraint = {
        attachment,
        goal: support.solver.target(endpoint),
        reach: support.solver.range(goal.fold),
        fold: goal.fold,
        ...(goal.load === undefined ? {} : { load: goal.load }),
        ...(blade === undefined
          ? {
              pelvis: {
                pivot:
                  preview.frames[
                    QUADRUPED_SKELETON_INDEX[
                      QUADRUPED_PELVIS_BONE
                    ]
                  ]!.translation,
                glenoid: attachment,
              },
            }
          : {
              scapula: {
                pivot:
                  preview.frames[
                    QUADRUPED_SKELETON_INDEX[blade]
                  ]!.translation,
                glenoid: attachment,
              },
            }),
      };
      return {
        endpoint,
        fold: goal.fold,
        attachment,
        solver: support.solver,
        ...(blade === undefined ? {} : { blade }),
        constraint: result,
      };
    }
  }

  /**
   * Achieve four unchanged foot poses with one explicit whole-body
   * trajectory.
   */
  function sample(
    goals: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRidePoseGoal>>,
    nod: number,
    preferredRoot: number,
  ): AutoMovieArchetype<Id, Dimension> {
    const {
      axial,
      targets,
      coordinateScale,
      range,
      bar,
      pelvis: turn,
    }: IQuadrupedRidePoseTypesSettled = settle(goals, nod);
    /**
     * Solve the shared-root limbs and prove their canonical FK.
     */
    function geometry(): ReturnType<typeof pose.position> {
      const height: number = chooseQuadrupedBodyRoot(
        range,
        preferredRoot,
        coordinateScale,
      );
      const root: IAutoMovieTransform = AutoMovieArchetypeFrame.upright({
        x: 0,
        y: height,
        z: 0,
      });
      const turned: QuadrupedPosePlanMutableGoals = { ...axial };
      // Both hips ride one pelvis, turned as far as the hind needing it most requires.
      const pelvis: number = turn(height);
      if (pelvis !== 0)
        turned[QUADRUPED_PELVIS_BONE] = bar(QUADRUPED_PELVIS_BONE, pelvis);
      // A fore's blade turn joins the axial goals as its limb is solved.
      const solved: Readonly<
        Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
      > = {
        leftFore: solve(targets.leftFore),
        rightFore: solve(targets.rightFore),
        leftHind: solve(targets.leftHind),
        rightHind: solve(targets.rightHind),
      };
      return pose.position(solved, root, turned);

      /**
       * One limb's chain at the chosen root and pelvis turn.
       */
      function solve(
        target: QuadrupedRidePoseTypesTarget,
      ): readonly IAutoMovieVector3[] {
        const prepared: IQuadrupedLimbFold = target.solver.prepare(target.fold);
        const hip: IQuadrupedScapulaJoint | undefined =
          target.constraint.pelvis;
        const blade: QuadrupedScapulaBone | undefined = target.blade;
        const scapula: IQuadrupedScapulaJoint | undefined = target.constraint.scapula;
        const limit: IAutoMovieAngleRange | undefined =
          blade === undefined ? undefined : humerus.get(blade);
        if (
          blade !== undefined && scapula !== undefined && limit !== undefined &&
          target.constraint.goal.x === scapula.glenoid.x
        ) {
          const fitted: IQuadrupedForeSolution | undefined =
            solveQuadrupedForeAttachment(
              {
                joint: scapula,
                target: target.constraint.goal,
                height,
                reach: target.constraint.reach,
                margin: 256 * Number.EPSILON * coordinateScale,
                upper: uppers[blade],
                lowerLength: prepared.lowerLength,
                flexion: limit,
              },
              (joint: IAutoMovieVector3): readonly IAutoMovieVector3[] | undefined => {
                try {
                  return prepared.solve(joint, short(target, joint));
                } catch (error) {
                  if (error instanceof RangeError) return undefined;
                  throw error;
                }
              },
            );
          if (fitted !== undefined) {
            if (fitted.turn !== 0) turned[blade] = bar(blade, fitted.turn);
            return fitted.points;
          }
        }
        const attachment: IAutoMovieVector3 =
          hip === undefined
            ? shoulder(target, height, turned)
            : glenoidQuadrupedScapula(hip, pelvis);
        const joint: IAutoMovieVector3 = {
          ...attachment,
          y: attachment.y + height,
        };
        return prepared.solve(joint, short(target, joint));
      }
    }

    /**
     * A swinging hoof's endpoint where its leg reaches at the chosen root:
     * its goal where the leg reaches it, otherwise the point its leg just
     * reaches straight toward the goal from the joint, as a swinging foot
     * adapts to the body the planted ones carry. A limb that cannot reach
     * its target stops short of it along the line to it, as FABRIK
     * (Aristidou and Lasenby 2011) and ozz-animation's two-bone job (744eb9d,
     * src/animation/runtime/ik_two_bone_job.cc) leave it and as
     * `AutoMovieMotionLegged.move` does: the hoof keeps its goal's direction
     * from the joint, so its arc keeps its own shape about the swing's
     * middle. Raising it under the joint instead, its fore-aft place kept,
     * threw a far-reaching hind hoof up at the swing's start or end. A
     * loaded hoof keeps its goal: its leg's reach capped the root.
     */
    function short(
      target: QuadrupedRidePoseTypesTarget,
      joint: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      if ((target.constraint.load ?? 1) >= 1) return target.endpoint;
      const goal: IAutoMovieVector3 = target.constraint.goal;
      const reach: number =
        target.constraint.reach.maximum -
        512 * Number.EPSILON * Math.max(1, coordinateScale);
      const dx: number = goal.x - joint.x;
      const dy: number = goal.y - joint.y;
      const dz: number = goal.z - joint.z;
      const distance: number = Math.hypot(dx, dy, dz);
      if (distance <= reach) return target.endpoint;
      const shortfall: number = reach / distance - 1;
      return {
        x: target.endpoint.x + dx * shortfall,
        y: target.endpoint.y + dy * shortfall,
        z: target.endpoint.z + dz * shortfall,
      };
    }
    const prepared: ReturnType<typeof geometry> = geometry();
    // Current metadata, model/carrier emission and the final solid floor
    // check always execute, even when the admitted numerical geometry matches.
    const result: AutoMovieArchetype<Id, Dimension> = prepared.emit();

    // Terminal support alone cannot admit an elbow or folded lower bar
    // below the same floor. Verify those solids after exact FK.
    const roundoff: number = 256 * Number.EPSILON * coordinateScale;
    if (goals.leftFore.surface === undefined)
      for (const { place, lowest } of limbFloors) {
        const part: IAutoMovieModelPart = result.parts[place]!;
        const bottom: number = lowest(part.transform);
        if (bottom < -roundoff)
          throw new RangeError(
            `Quadruped ${part.id} penetrates its local floor by ${-bottom} m`,
          );
      }
    return result;

    /**
     * A fore limb's shoulder joint at the chosen root: its blade turns only
     * as far as reach needs, and the turn joins the axial goals.
     */
    function shoulder(
      target: QuadrupedRidePoseTypesTarget,
      height: number,
      turned: QuadrupedPosePlanMutableGoals,
    ): IAutoMovieVector3 {
      const joint: IQuadrupedScapulaJoint | undefined =
        target.constraint.scapula;
      const blade: QuadrupedScapulaBone | undefined = target.blade;
      if (joint === undefined || blade === undefined) return target.attachment;
      const angle: number = leastQuadrupedScapula(
        joint,
        target.constraint.goal,
        target.constraint.reach,
        height,
        256 * Number.EPSILON * coordinateScale,
      );
      if (angle === 0) return target.attachment;
      turned[blade] = bar(blade, angle);
      return glenoidQuadrupedScapula(joint, angle);
    }
  }

  /**
   * One contact's frame at the root and axial pose `sample` reaches, read
   * from its carrier's chain alone: the root and the turns the four goals
   * settle, the body's frames lowered from them, and the contact carried by
   * its bone's motion from neutral, as the full emission carries it.
   */
  function frame(
    goals: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRidePoseGoal>>,
    nod: number,
    preferredRoot: number,
    id: string,
  ): IAutoMovieTransform | undefined {
    // The id enters here, resolved by one scan of the carried contacts.
    const contact: IQuadrupedRidePoseTypesCarried | undefined = carried.find(
      (each: IQuadrupedRidePoseTypesCarried): boolean => each.id === id,
    );
    if (contact === undefined) return undefined;
    return moveQuadrupedRigDelta(
      contact.frame,
      contact.bone,
      betweenQuadrupedRigDelta(neutral.frames, body(goals, nod, preferredRoot)),
      id,
    );
  }

  /**
   * The hindquarters' rigid motion from the neutral model at the pose
   * `sample` reaches, read from the root and the pelvis's turn alone, as
   * `frame` reads a contact.
   */
  function quarters(
    goals: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRidePoseGoal>>,
    nod: number,
    preferredRoot: number,
  ): AutoMovieArchetypeFrame.IMotion {
    return betweenQuadrupedRigDelta(
      neutral.frames,
      body(goals, nod, preferredRoot),
    )[QUADRUPED_SKELETON_INDEX[QUADRUPED_PELVIS_BONE]]!;
  }

  /**
   * The body's model-space frames at the root and axial pose `sample`
   * reaches: the root and the turns the four goals settle, the frames lowered
   * from them without solving a limb.
   */
  function body(
    goals: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRidePoseGoal>>,
    nod: number,
    preferredRoot: number,
  ): IQuadrupedPosePlanState["frames"] {
    const settled: IQuadrupedRidePoseTypesSettled = settle(goals, nod);
    const height: number = chooseQuadrupedBodyRoot(
      settled.range,
      preferredRoot,
      settled.coordinateScale,
    );
    const turned: QuadrupedPosePlanMutableGoals = { ...settled.axial };
    const pelvis: number = settled.pelvis(height);
    if (pelvis !== 0)
      turned[QUADRUPED_PELVIS_BONE] = settled.bar(
        QUADRUPED_PELVIS_BONE,
        pelvis,
      );
    return pose.read(
      AutoMovieArchetypeFrame.upright({ x: 0, y: height, z: 0 }),
      turned,
    ).frames;
  }
}
