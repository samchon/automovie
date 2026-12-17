import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieAngleRange,
  IAutoMovieArticulatedRig,
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import type { IQuadrupedForeAttachment } from "../quadruped-anatomy/IQuadrupedForeAttachment";
import type { IQuadrupedForeSolution } from "../quadruped-anatomy/IQuadrupedForeSolution";
import type { IQuadrupedLimbFold } from "../quadruped-anatomy/IQuadrupedLimbFold";
import type { IQuadrupedLimbRange } from "../quadruped-anatomy/IQuadrupedLimbRange";
import type { IQuadrupedPelvisHip } from "../quadruped-anatomy/IQuadrupedPelvisHip";
import type { IQuadrupedRootCircle } from "../quadruped-anatomy/IQuadrupedRootCircle";
import type { IQuadrupedRootRangeConstraint } from "../quadruped-anatomy/IQuadrupedRootRangeConstraint";
import type { IQuadrupedRootRangeRange } from "../quadruped-anatomy/IQuadrupedRootRangeRange";
import type { IQuadrupedRootRangeRelaxed } from "../quadruped-anatomy/IQuadrupedRootRangeRelaxed";
import type { IQuadrupedScapulaJoint } from "../quadruped-anatomy/IQuadrupedScapulaJoint";
import { QUADRUPED_PELVIS_BONE } from "../quadruped-anatomy/QUADRUPED_PELVIS_BONE";
import { QUADRUPED_SCAPULA_BONES } from "../quadruped-anatomy/QUADRUPED_SCAPULA_BONES";
import { QUADRUPED_SKELETON_INDEX } from "../quadruped-anatomy/QUADRUPED_SKELETON_INDEX";
import type { QuadrupedScapulaBone } from "../quadruped-anatomy/QuadrupedScapulaBone";
import { boundsQuadrupedRootRange } from "../quadruped-anatomy/boundsQuadrupedRootRange";
import { cutsQuadrupedForeRoot } from "../quadruped-anatomy/cutsQuadrupedForeRoot";
import { cutsQuadrupedForeTravel } from "../quadruped-anatomy/cutsQuadrupedForeTravel";
import { glenoidQuadrupedScapula } from "../quadruped-anatomy/glenoidQuadrupedScapula";
import { intersectQuadrupedRootCircles } from "../quadruped-anatomy/intersectQuadrupedRootCircles";
import { leastQuadrupedScapula } from "../quadruped-anatomy/leastQuadrupedScapula";
import { prepareQuadrupedDistalFit } from "../quadruped-anatomy/prepareQuadrupedDistalFit";
import { quadrupedPelvisHip } from "../quadruped-anatomy/quadrupedPelvisHip";
import type { readQuadrupedJoints } from "../quadruped-anatomy/readQuadrupedJoints";
import { relaxQuadrupedRootRange } from "../quadruped-anatomy/relaxQuadrupedRootRange";
import { solveQuadrupedForeAttachment } from "../quadruped-anatomy/solveQuadrupedForeAttachment";
import { turnQuadrupedPelvis } from "../quadruped-anatomy/turnQuadrupedPelvis";
import { prepareQuadrupedRestFloor as quadrupedRestFloorPrepare } from "../quadruped-footing/prepareQuadrupedRestFloor";
import type { IPrepareQuadrupedPosePrepared } from "./IPrepareQuadrupedPosePrepared";
import type { IQuadrupedCarriageOfResult } from "./IQuadrupedCarriageOfResult";
import type { IQuadrupedForeRootFit } from "./IQuadrupedForeRootFit";
import type { IQuadrupedPosePlanState } from "./IQuadrupedPosePlanState";
import type { IQuadrupedRideForeTarget } from "./IQuadrupedRideForeTarget";
import type { IQuadrupedRidePoseGoal } from "./IQuadrupedRidePoseGoal";
import type { IQuadrupedRidePoseGoalsPrepared } from "./IQuadrupedRidePoseGoalsPrepared";
import type { IQuadrupedRidePoseSelection } from "./IQuadrupedRidePoseSelection";
import type { IQuadrupedRidePoseTypesCarried } from "./IQuadrupedRidePoseTypesCarried";
import type { IQuadrupedRidePoseTypesSettled } from "./IQuadrupedRidePoseTypesSettled";
import type { IQuadrupedRideTerminalEnd } from "./IQuadrupedRideTerminalEnd";
import type { IQuadrupedSupportKey } from "./IQuadrupedSupportKey";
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
import { fitQuadrupedSupportKey } from "./fitQuadrupedSupportKey";
import { moveQuadrupedRigDelta } from "./moveQuadrupedRigDelta";
import { nearestQuadrupedForeRoot } from "./nearestQuadrupedForeRoot";
import { ofQuadrupedRideTerminal } from "./ofQuadrupedRideTerminal";
import { prepareQuadrupedPose } from "./prepareQuadrupedPose";

/**
 * Prepare lengths, terminal solids, carrier policy and shared FK once.
 * @param animal The neutral model, never changed by preparation or sampling.
 * @param bindings The admitted carriage of the same rig and model.
 * @param source Admitted independent joints and attachments read from that
 * same model.
 * @returns A sampler sharing each admitted root, or the terminal and chain findings.
 * @throws {RangeError} If a prepared model or the sampler's exact current goals cannot be represented.
 */
export function prepareQuadrupedRidePose<Id extends string, Dimension extends string>(
  animal: AutoMovieArchetype<Id, Dimension>,
  bindings: IQuadrupedCarriageOfResult,
  source: ReturnType<typeof readQuadrupedJoints>,
): AutoMovieArchetype.IAdmission<(
  goals: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRidePoseGoal>>,
  nod: number,
  preferredRoot: number,
  guide?: IQuadrupedSupportKey,
) => IQuadrupedRidePoseGoalsPrepared<Id, Dimension>> {
  const pose: IPrepareQuadrupedPosePrepared<Id, Dimension> =
    prepareQuadrupedPose(animal, bindings.parts, bindings.contacts, true);
  const neutral: IQuadrupedPosePlanState = pose.read();
  const humerus: ReadonlyMap<QuadrupedScapulaBone, IAutoMovieAngleRange> =
    new Map(
      (["leftFore", "rightFore"] as const).flatMap(
        (
          limb: "leftFore" | "rightFore",
        ): [QuadrupedScapulaBone, IAutoMovieAngleRange][] => {
          const limit: IAutoMovieAngleRange | undefined = flexion(
            AutoMovieArchetypeQuadrupedBody.BONES[limb][0],
          );
          return limit === undefined
            ? []
            : [[QUADRUPED_SCAPULA_BONES[limb], limit]];
        },
      ),
    );
  const uppers: Readonly<Record<QuadrupedScapulaBone, IAutoMovieVector3>> = {
    leftForeScapula: AutoMovieCoreVector3.subtract(
      source.limbs.leftFore[1]!,
      source.limbs.leftFore[0]!,
    ),
    rightForeScapula: AutoMovieCoreVector3.subtract(
      source.limbs.rightFore[1]!,
      source.limbs.rightFore[0]!,
    ),
  };
  const pitch = AutoMovieCoreQuaternion.prepareAxisAngle({
    x: 1,
    y: 0,
    z: 0,
  });
  function end(
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
  ): AutoMovieArchetype.IAdmission<QuadrupedRideTerminalBinding> {
    // The elbow's or stifle's declared flexion bounds the limb's reach band.
    return ofQuadrupedRideTerminal(
      limb,
      source.limbs[limb],
      animal.parts.find(
        (part: IAutoMovieModelPart): boolean =>
          part.id === AutoMovieArchetypeQuadrupedBody.BONES[limb][3],
      ),
      flexion(AutoMovieArchetypeQuadrupedBody.BONES[limb][1]),
      animal.archetype,
    );
  }
  /** The authored clinical range used by a mounted limb's solver. */
  function flexion(
    bone: AutoMovieArchetypeQuadrupedBody.Bone,
  ): IAutoMovieAngleRange | undefined {
    const joint: IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone>["bones"][number]["joint"] | undefined =
      pose.rig.bones.find(
        (
          each: IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone>["bones"][number],
        ): boolean => each.bone === bone,
      )?.joint;
    const range: IAutoMovieAngleRange | undefined = joint?.type === "spherical" && joint.limit.type === "clinical"
      ? (joint.limit.constraint.flexion ?? undefined)
      : undefined;
    if (range === undefined) return undefined;
    // The fitted angles are decomposed again when the pose is emitted.
    // Keep representable room inside the measured limits for that round trip.
    const inset: number = Math.min(
      (range.max - range.min) / 4,
      64 * Number.EPSILON * 180,
    );
    return { min: range.min + inset, max: range.max - inset };
  }
  const leftFore = end("leftFore");
  const rightFore = end("rightFore");
  const leftHind = end("leftHind");
  const rightHind = end("rightHind");
  if (
    !leftFore.success ||
    !rightFore.success ||
    !leftHind.success ||
    !rightHind.success
  )
    return {
      success: false, value: null,
      errors: [leftFore, rightFore, leftHind, rightHind].flatMap((terminal) => terminal.success ? [] : terminal.errors),
    };
  const ends: Readonly<
    Record<
      AutoMovieArchetypeQuadrupedBody.Limb,
      QuadrupedRideTerminalBinding
    >
  > = {
    leftFore: leftFore.value,
    rightFore: rightFore.value,
    leftHind: leftHind.value,
    rightHind: rightHind.value,
  };
  function distal(
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
  ): ReturnType<typeof prepareQuadrupedDistalFit> {
    return prepareQuadrupedDistalFit(
      source.limbs[limb],
      limb.endsWith("Fore"),
      AutoMovieArchetypeQuadrupedBody.BONES[limb].map(flexion),
    );
  }
  const folds = {
    leftFore: distal("leftFore"),
    rightFore: distal("rightFore"),
    leftHind: distal("leftHind"),
    rightHind: distal("rightHind"),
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
    (
      contact: IAutoMovieAffordance,
      place: number,
    ): IQuadrupedRidePoseTypesCarried[] => {
      const bone: AutoMovieArchetypeQuadrupedBody.Bone =
        bindings.contacts[place]!;
      return limbBones.includes(bone) ||
        blades.includes(bone) ||
        held.includes(contact.id)
        ? []
        : [{ id: contact.id, bone, frame: contact.frame }];
    },
  );
  const carriedById: ReadonlyMap<string, IQuadrupedRidePoseTypesCarried> = new Map(
    carried.map(
      (
        contact: IQuadrupedRidePoseTypesCarried,
      ): readonly [string, IQuadrupedRidePoseTypesCarried] => [
        contact.id,
        contact,
      ],
    ),
  );
  return { success: true, value: prepareSample };

  /** Prepare the root once for the consumers that read this pose. */
  function prepareSample(
    goals: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRidePoseGoal>>,
    nod: number,
    preferredRoot: number,
    guide?: IQuadrupedSupportKey,
  ): IQuadrupedRidePoseGoalsPrepared<Id, Dimension> {
    let selection: IQuadrupedRidePoseSelection | undefined;
    let rigid: ReturnType<typeof body> | undefined;
    let preview: IQuadrupedRidePoseTypesSettled | undefined;
    let checked: boolean = false;
    let spatial: boolean = false;
    const rigidFrames = (): ReturnType<typeof body> => (rigid ??=
      body(selected()));
    return {
      key: (): IQuadrupedSupportKey => {
        bindGuide();
        if (guide !== undefined) return guide;
        const selection = selected();
        const { solved } = position(selection);
        type Limb = AutoMovieArchetypeQuadrupedBody.Limb;
        function coordinates(limb: Limb): IQuadrupedSupportKey["limbs"][Limb] {
          const points = solved[limb];
          const target = selection.settled.targets[limb];
          // A loaded forelimb may have required the full body solve.
          // A free hind leg with an unturned pelvis can still use the
          // ordinary swing law at that solved root. Its target already
          // includes the body's fore-aft shift.
          if (
            !spatial && target.adjustSwing && target.blade === undefined && selection.pelvis === 0
          ) {
            const swing = folds[limb].support(target.constraint, target.endpoint, true)
              .read(selection.root.height, 0, true);
            if (swing !== undefined) return swing;
          }
          const turn: number = target.blade === undefined
            ? selection.pelvis
            : (selection.root.fit.get(target)?.turn ?? 0);
          return {
            turn,
            cannon: Math.atan2(points[3]!.z - points[2]!.z, points[2]!.y - points[3]!.y),
            offset: points[3]!.z - target.constraint.goal.z,
          };
        }
        return {
          height: selection.root.height,
          shift: selection.frame.translation.z,
          limbs: {
            leftFore: coordinates("leftFore"),
            rightFore: coordinates("rightFore"),
            leftHind: coordinates("leftHind"),
            rightHind: coordinates("rightHind"),
          },
        };
      },
      sample: (): AutoMovieArchetype<Id, Dimension> => sample(goals.leftFore.surface === undefined, selected()),
      frame(id: string): IAutoMovieTransform | undefined {
        const contact: IQuadrupedRidePoseTypesCarried | undefined = carriedById.get(id);
        return contact === undefined ? undefined : moveQuadrupedRigDelta(
          contact.frame,
          contact.bone,
          rigidFrames(),
          id,
        );
      },
      quarters: (): AutoMovieArchetypeFrame.IMotion =>
        rigidFrames()[QUADRUPED_SKELETON_INDEX[QUADRUPED_PELVIS_BONE]]!,
    };

    /** Bind a sagittal key without settling a second, shifted pose for a key-only read. */
    function bindGuide(): void {
      if (checked) return;
      spatial = AutoMovieArchetypeQuadrupedBody.LIMBS.some((limb) => {
        const goal = goals[limb];
        return goal.x !== undefined || goal.surface !== undefined || goal.orientation !== undefined;
      });
      // A support course records sagittal angles and shifts. Even its
      // exact key cannot encode the lateral component of a spatial bar.
      if (spatial) guide = undefined;
      if (spatial || guide !== undefined) {
        checked = true;
        return;
      }
      preview = settle(goals, nod, 0, undefined, undefined, "preview");
      const { targets, floor } = preview;
      function constraint(limb: AutoMovieArchetypeQuadrupedBody.Limb) {
        const target = targets[limb];
        return folds[limb].support(
          target.constraint,
          target.endpoint,
          target.adjustSwing,
        );
      }
      guide = fitQuadrupedSupportKey({
        leftFore: constraint("leftFore"),
        rightFore: constraint("rightFore"),
        leftHind: constraint("leftHind"),
        rightHind: constraint("rightHind"),
      }, preferredRoot, floor);
      checked = true;
    }

    /** Admit the four support goals when a reader needs the model's root. */
    function selected(): IQuadrupedRidePoseSelection {
      if (selection !== undefined) return selection;
      bindGuide();
      if (guide !== undefined) {
        let settled = preview !== undefined && guide.shift === 0
          ? preview
          : settle(
              goals,
              nod,
              guide.shift,
              preview?.preview,
              preview?.floor,
              "preview",
            );
        const preferred = guide;
        type Limb = AutoMovieArchetypeQuadrupedBody.Limb;
        function vertical(limb: Limb, delta: number) {
          const target = settled.targets[limb];
          const { turn, cannon, offset } = preferred.limbs[limb];
          return folds[limb].vertical(
            target.constraint,
            target.adjustSwing,
            turn,
            cannon,
            (target.adjustSwing ? offset : 0) - delta,
          );
        }
        let minimum: number = settled.floor;
        let maximum: number = Infinity;
        let planted: number = settled.floor;
        const bounds = AutoMovieArchetypeQuadrupedBody.LIMBS.map((limb) =>
          vertical(limb, 0),
        );
        for (const bound of bounds) {
          if (bound.lower !== undefined)
            planted = Math.max(planted, bound.minimum);
          minimum = Math.max(minimum, bound.minimum);
          maximum = Math.min(maximum, bound.maximum);
        }
        let height: number = Math.max(
          settled.floor,
          Math.min(maximum, Math.max(guide.height, minimum)),
        );
        if (planted > maximum) {
          // A vertical slice can miss the common arc even though the next
          // slice is feasible. Check every pair of planted limits. A change
          // of the tightest limb cannot select a different pair by itself.
          let delta: number = Infinity;
          for (const { upper: hi } of bounds) {
            if (hi === undefined) continue;
            for (const { lower: lo, minimum } of bounds)
              if (lo !== undefined && Number.isFinite(minimum))
                consider(hi, lo);
          }
          function consider(
            hi: IQuadrupedRootCircle,
            lo: IQuadrupedRootCircle,
          ): void {
            intersectQuadrupedRootCircles(hi, lo, (y, z) => {
              if (
                y < Math.max(lo.y, hi.y, settled.floor) || Math.abs(z) >= Math.abs(delta)
              )
                return;
              // The intersected pair already meets by construction. Test
              // every other bound at this shift, including the opposite
              // end of each participating limb's interval.
              for (
                const [index, limb] of
                AutoMovieArchetypeQuadrupedBody.LIMBS.entries()
              ) {
                const next = vertical(limb, z);
                if (bounds[index]!.upper !== hi && next.maximum < y) return;
                if (
                  bounds[index]!.lower !== lo && next.lower !== undefined && next.minimum > y
                )
                  return;
              }
              delta = z;
              height = y;
            });
          }
          if (!Number.isFinite(delta))
            throw new RangeError("The planted limbs have no common guided support");
          guide = { ...guide, shift: guide.shift + delta };
          settled =
            settle(goals, nod, delta, settled.preview, settled.floor, "preview");
        }
        const pelvis: number = guide.limbs.leftHind.turn;
        const axial: QuadrupedPosePlanMutableGoals = { ...settled.axial };
        if (pelvis !== 0)
          axial[QUADRUPED_PELVIS_BONE] =
            settled.bar(QUADRUPED_PELVIS_BONE, pelvis);
        return (selection = {
          guide, settled, pelvis, axial,
          root: { height, fit: new Map() },
          frame: AutoMovieArchetypeFrame.upright({ x: 0, y: height, z: guide.shift }),
        });
      }
      let settled: IQuadrupedRidePoseTypesSettled = settle(goals, nod);
      const fore: readonly IQuadrupedRideForeTarget[] = prepareFore(settled);
      let root: IQuadrupedRidePoseSelection["root"] = foreRoot(
        settled,
        preferredRoot,
        fore,
      );
      let shift: number = 0;
      // Even in single fore support, a trailing humerus can reach its limit
      // before the leading foot admits the required body height. Search
      // the sections of the two reachable sets in order of fore-aft travel.
      // Recheck each candidate against all four feet at their original goals.
      if (fore.length === 2 && root.fit.size !== fore.length &&
          ((goals.leftFore.load ??
            1) === 1 ||
            (goals.rightFore.load ??
            1) === 1) &&
          AutoMovieArchetypeQuadrupedBody.LIMBS.every(
            (limb: AutoMovieArchetypeQuadrupedBody.Limb): boolean =>
              goals[limb].x === undefined && goals[limb].surface === undefined &&
              goals[limb].orientation === undefined,
          )) {
        const circles: IQuadrupedRootCircle[] = [];
        let minimum: number = -Infinity;
        let maximum: number = Infinity;
        for (const { input } of fore) {
          cutsQuadrupedForeRoot(input, circles);
          const span: number = AutoMovieCoreVector3.distance(input.joint.glenoid, input.joint.pivot) +
            input.reach.maximum;
          const centre: number = input.target.z - input.joint.pivot.z;
          minimum = Math.max(minimum, centre - span);
          maximum = Math.min(maximum, centre + span);
        }
        const basePreview: IQuadrupedPosePlanState = settled.preview;
        const baseFloor: number = settled.floor;
        const travel: IQuadrupedForeRootFit<Pick<IQuadrupedRidePoseSelection, "settled" | "root">> | undefined = nearestQuadrupedForeRoot(
          0,
          { minimum, maximum },
          cutsQuadrupedForeTravel(circles),
          Math.max(1e-6, 256 * Number.EPSILON * settled.coordinateScale),
          (
            z: number,
          ): Pick<IQuadrupedRidePoseSelection, "settled" | "root"> | undefined => {
            let trial: IQuadrupedRidePoseTypesSettled;
            try {
              trial = settle(goals, nod, z, basePreview, baseFloor);
            } catch (error) {
              if (error instanceof RangeError) return undefined;
              throw error;
            }
            const fit: IQuadrupedRidePoseSelection["root"] = foreRoot(
              trial,
              preferredRoot,
              prepareFore(trial),
            );
            return fit.fit.size === fore.length
              ? { settled: trial, root: fit }
              : undefined;
          },
        );
        if (travel !== undefined) {
          settled = travel.fit.settled;
          root = travel.fit.root;
          shift = travel.height;
        }
      }
      const frame: IAutoMovieTransform = AutoMovieArchetypeFrame.upright({
        x: 0,
        y: root.height,
        z: shift,
      });
      const pelvis: number = settled.pelvis(root.height);
      const axial: QuadrupedPosePlanMutableGoals = { ...settled.axial };
      if (pelvis !== 0)
        axial[QUADRUPED_PELVIS_BONE] =
          settled.bar(QUADRUPED_PELVIS_BONE, pelvis);
      return (selection = { settled, root, frame, axial, pelvis });
    }
  }

  /**
   * The root range four goals admit under one nod, before any chain is
   * solved: the axial goals, the previewed frames, each limb's target and its
   * root constraint relaxed against the body's floor, and how the pelvis and
   * an axial bar turn.
   */
  function settle(
    goals: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRidePoseGoal>>,
    nod: number,
    shift: number = 0,
    basePreview?: IQuadrupedPosePlanState,
    knownFloor?: number,
    mode?: "preview",
  ): IQuadrupedRidePoseTypesSettled {
    const axial: QuadrupedPosePlanGoals = {
      neck: {
        kind: "rotation",
        rotation: AutoMovieCoreQuaternion.multiply(
          pitch(nod),
          neutral.frames[QUADRUPED_SKELETON_INDEX.neck]!
            .rotation,
        ),
      },
    };
    const preview: IQuadrupedPosePlanState =
      basePreview !== undefined
        ? {
            joints: basePreview.joints,
            frames: shift === 0
              ? basePreview.frames
              : basePreview.frames.map(
                  (
                    frame: IAutoMovieTransform | undefined,
                  ): IAutoMovieTransform | undefined =>
                    frame === undefined
                      ? undefined
                      : {
                          ...frame,
                          translation: {
                            x: frame.translation.x,
                            y: frame.translation.y,
                            z: frame.translation.z + shift,
                          },
                        },
                ),
          }
        : nod === 0 && shift === 0
          ? neutral
          : pose.read(
              shift === 0
                ? undefined
                : AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: shift }),
              axial,
            );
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
    // Pure Z translation leaves every part's lowest world Y invariant.
    const floor: number = knownFloor ?? -pose.bodyFloor(preview.frames);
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
    const settled: IQuadrupedRootRangeRelaxed = mode === "preview"
      ? { range: { minimum: floor, maximum: floor }, constraints }
      : relaxQuadrupedRootRange(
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
      if (
        target.constraint.fold !== undefined &&
        target.fold !== target.constraint.fold
      ) {
        target.fold = target.constraint.fold;
        target.prepared = target.solver.prepare(target.fold);
      }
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
      const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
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
          ): IQuadrupedPelvisHip => quadrupedPelvisHip(
            targets[limb].constraint, height > settled.range.maximum,
          ),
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
        endpoint = AutoMovieCoreVector3.addScaled(
          { x, y: point.y - run / normal.y, z: goal.z },
          normal,
          offset,
        );
      }
      const blade: QuadrupedScapulaBone | undefined =
        limb === "leftFore" || limb === "rightFore"
          ? QUADRUPED_SCAPULA_BONES[limb]
          : undefined;
      const prepared: IQuadrupedLimbFold = support.solver.prepare(goal.fold);
      const result: IQuadrupedRootRangeConstraint = {
        attachment,
        goal: support.solver.target(endpoint),
        reach: prepared.reach,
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
        adjustSwing: goal.x === undefined && surface === undefined &&
          goal.orientation === undefined && goal.lift > 0 && (goal.load ?? 1) < 1,
        attachment,
        solver: support.solver,
        prepared,
        ...(blade === undefined ? {} : { blade }),
        constraint: result,
      };
    }
  }

  /** Bind each shoulder to the selected posture and its exact foot target. */
  function prepareFore(
    { targets, coordinateScale }: IQuadrupedRidePoseTypesSettled,
  ): readonly IQuadrupedRideForeTarget[] {
    return [targets.leftFore, targets.rightFore].flatMap(
      (target: QuadrupedRidePoseTypesTarget): IQuadrupedRideForeTarget[] => {
        const blade: QuadrupedScapulaBone | undefined = target.blade;
        const joint: IQuadrupedScapulaJoint | undefined = target.constraint.scapula;
        const limit: IAutoMovieAngleRange | undefined = blade === undefined ? undefined : humerus.get(blade);
        if (blade === undefined || joint === undefined || limit === undefined)
          return [];
        const distalFit = folds[target === targets.leftFore ? "leftFore" : "rightFore"].fit;
        const prepared: IQuadrupedLimbFold = target.prepared;
        const input: Omit<IQuadrupedForeAttachment, "height"> = {
          joint,
          target: target.constraint.goal,
          reach: target.constraint.reach,
          margin: 256 * Number.EPSILON * coordinateScale,
          upper: uppers[blade],
          lowerLength: prepared.lowerLength,
          flexion: limit,
        };
        return [{
          target,
          input,
          fit: (y: number, z?: number): IQuadrupedForeSolution | undefined =>
            solveQuadrupedForeAttachment(
              { ...input, height: y, target: z === undefined ? input.target : { ...input.target, z } },
              (
                shoulder: IAutoMovieVector3,
                turn: number,
              ): readonly IAutoMovieVector3[] | undefined => {
                // An exact pin outside the folded reach cannot yield an
                // admissible triangle. Leave boundary roundoff to the IK,
                // and let unloaded legs shorten before testing their reach.
                if (z !== undefined || (target.constraint.load ?? 1) >= 1) {
                  const distance: number = Math.hypot(
                    input.target.x - shoulder.x,
                    input.target.y - shoulder.y,
                    (z ?? input.target.z) - shoulder.z,
                  );
                  if (distance > input.reach.maximum + input.margin ||
                      distance < input.reach.minimum - input.margin) return undefined;
                }
                const endpoint: IAutoMovieVector3 = z === undefined
                  ? short(target, shoulder, coordinateScale)
                  : { ...target.endpoint, z: target.endpoint.z + (z - input.target.z) };
                if (prepared.trySolve !== undefined) {
                  const points = prepared.trySolve(shoulder, endpoint);
                  return points === undefined ? undefined : distalFit(points, turn);
                }
                try {
                  return distalFit(prepared.solve(shoulder, endpoint), turn);
                } catch (error) {
                  if (error instanceof RangeError) return undefined;
                  throw error;
                }
              },
            ),
        }];
      },
    );
  }

  /**
   * Choose one root whose fore joints can reach the original feet within
   * their flexion ranges. The radial reach interval alone admits shoulders
   * outside that angular limit. Keep the preferred root when it fits, and
   * find the nearest shared height on the sagittal boundary when it does not.
   */
  function foreRoot(
    settled: IQuadrupedRidePoseTypesSettled,
    preferredRoot: number,
    fore: readonly IQuadrupedRideForeTarget[],
  ): IQuadrupedForeRootFit<ReadonlyMap<QuadrupedRidePoseTypesTarget, IQuadrupedForeSolution>> {
    const { targets, range, coordinateScale, floor }: IQuadrupedRidePoseTypesSettled = settled;
    const height: number = chooseQuadrupedBodyRoot(
      range,
      preferredRoot,
      coordinateScale,
    );
    type Fits = ReadonlyMap<QuadrupedRidePoseTypesTarget, IQuadrupedForeSolution>;
    const nominal: Fits = at(height, false);
    if (nominal.size === fore.length || fore.some(({ input }): boolean =>
      Math.abs(input.target.x - input.joint.glenoid.x) > input.margin / 4,
    )) return { height, fit: nominal };
    const roundoff: number = 256 * Number.EPSILON * coordinateScale;
    // First keep both fore targets. An unloaded hind can move closer
    // to the hip before an airborne fore hoof has to change longitude.
    const constraints: Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRootRangeConstraint> = {
      leftFore: targets.leftFore.constraint,
      rightFore: targets.rightFore.constraint,
      leftHind: targets.leftHind.constraint,
      rightHind: targets.rightHind.constraint,
    };
    const jointRange: IQuadrupedRootRangeRange =
      (constraints.leftHind.load ?? 1) < 1 || (constraints.rightHind.load ?? 1) < 1
        ? boundsQuadrupedRootRange(constraints, floor, undefined, true)
        : range;
    const searchTolerance: number = Math.max(1e-6, roundoff);
    const exact: IQuadrupedForeRootFit<Fits> | undefined = nearestQuadrupedForeRoot(
      height,
      jointRange,
      fore.flatMap(({ input }): number[] => cutsQuadrupedForeRoot(input)),
      searchTolerance,
      (y: number): Fits | undefined => complete(y, false),
    );
    if (exact !== undefined) return exact;
    if (!fore.some(({ target }): boolean => target.adjustSwing))
      return { height, fit: nominal };
    // Keep the placed supports exact. An unloaded swing may travel less
    // longitudinally to share their feasible root without losing its lift.
    const adjusted: Fits = at(height, true);
    if (adjusted.size === fore.length) return { height, fit: adjusted };
    const free: ReadonlySet<"leftFore" | "rightFore"> = new Set(
      (["leftFore", "rightFore"] as const).filter((limb) =>
        fore.some(
          ({ target }): boolean => target === targets[limb] && target.adjustSwing,
        ),
      ),
    );
    const movable: IQuadrupedRootRangeRange = boundsQuadrupedRootRange(
      constraints,
      floor,
      free,
      true,
    );
    return nearestQuadrupedForeRoot(
      height,
      movable,
      fore.flatMap(({ target, input }): number[] => cutsQuadrupedForeRoot(
        input, target.adjustSwing ? "free-swing" : undefined,
      )),
      searchTolerance,
      (y: number): Fits | undefined => complete(y, true),
    ) ?? { height, fit: adjusted };

    function complete(y: number, adjust: boolean): Fits | undefined {
      const fitted: Fits = at(y, adjust);
      return fitted.size === fore.length ? fitted : undefined;
    }

    /** Solve both forelimbs against one actual shared root. */
    function at(y: number, adjust: boolean): Fits {
      const fitted: Map<QuadrupedRidePoseTypesTarget, IQuadrupedForeSolution> = new Map();
      for (const { target, input, fit } of fore) {
        const solution: IQuadrupedForeSolution | undefined = fit(y);
        if (solution !== undefined) fitted.set(target, solution);
        else if (adjust && target.adjustSwing) {
          const span: number = AutoMovieCoreVector3.distance(input.joint.glenoid, input.joint.pivot) +
            input.reach.maximum;
          const middle: number = input.joint.pivot.z;
          const swung: IQuadrupedForeRootFit<IQuadrupedForeSolution> | undefined = nearestQuadrupedForeRoot(
            input.target.z,
            { minimum: middle - span, maximum: middle + span },
            cutsQuadrupedForeRoot(input, y),
            Math.max(1e-6, input.margin),
            (position: number): IQuadrupedForeSolution | undefined =>
              fit(y, position),
          );
          if (swung !== undefined) fitted.set(target, swung.fit);
        }
      }
      return fitted;
    }
  }

  /**
   * Keep a loaded goal. Shorten a swing beyond reach on its target ray,
   * following ozz-animation's two-bone job at 744eb9d.
   */
  function short(
    target: QuadrupedRidePoseTypesTarget,
    joint: IAutoMovieVector3,
    coordinateScale: number,
  ): IAutoMovieVector3 {
    if ((target.constraint.load ?? 1) >= 1) return target.endpoint;
    const goal: IAutoMovieVector3 = target.constraint.goal;
    const reach: number = target.constraint.reach.maximum -
      512 * Number.EPSILON * Math.max(1, coordinateScale);
    const dx: number = goal.x - joint.x;
    const dy: number = goal.y - joint.y;
    const dz: number = goal.z - joint.z;
    const distance: number = Math.hypot(dx, dy, dz);
    if (distance <= reach) return target.endpoint;
    // Preserve the lift of an unconstrained sagittal swing. Intersect
    // the reach circle with the requested horizontal line before falling
    // back to the straight radial projection for a spatial goal.
    if (
      target.constraint.pelvis !== undefined &&
      target.adjustSwing &&
      dx === 0
    ) {
      const drop: number = Math.min(reach, Math.abs(dy));
      const along: number = Math.sqrt((reach - drop) * (reach + drop));
      return {
        ...target.endpoint,
        y: target.endpoint.y + (Math.sign(dy) * drop - dy),
        z: target.endpoint.z + (Math.sign(dz) * along - dz),
      };
    }
    const shortfall: number = reach / distance - 1;
    return {
      x: target.endpoint.x + dx * shortfall,
      y: target.endpoint.y + dy * shortfall,
      z: target.endpoint.z + dz * shortfall,
    };
  }

  /**
   * Achieve four unchanged foot poses with one explicit whole-body
   * trajectory.
   */
  function sample(
    checkFlatGround: boolean,
    selection: IQuadrupedRidePoseSelection,
  ): AutoMovieArchetype<Id, Dimension> {
    const { solved, turned } = position(selection);
    const result = pose.position(solved, selection.frame, turned).emit();
    // Terminal support alone cannot admit an elbow or folded lower bar
    // below the same floor. Verify those solids after exact FK.
    const roundoff: number = 256 *
      Number.EPSILON *
      selection.settled.coordinateScale;
    if (checkFlatGround)
      for (const { place, lowest } of limbFloors) {
        const part: IAutoMovieModelPart = result.parts[place]!;
        const bottom: number = lowest(part.transform);
        if (bottom < -roundoff)
          throw new RangeError(
            `Quadruped ${part.id} penetrates its local floor by ${-bottom} m`,
          );
      }
    return result;
  }

  /** Resolve each chain once at the common root and pelvis turn. */
  function position(selection: IQuadrupedRidePoseSelection) {
    const { targets, coordinateScale, bar }: IQuadrupedRidePoseTypesSettled = selection.settled;
    const { axial, pelvis, guide } = selection;
    const { height, fit }: IQuadrupedRidePoseSelection["root"] = selection.root;
    /**
     * Solve the shared-root limbs and prove their canonical FK.
     */
    const turned: QuadrupedPosePlanMutableGoals = { ...axial };
    // A fore's blade turn joins the axial goals as its limb is solved.
    const solved: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
    > = {
      leftFore: solve("leftFore"),
      rightFore: solve("rightFore"),
      leftHind: solve("leftHind"),
      rightHind: solve("rightHind"),
    };
    return { solved, turned };

    /**
     * One limb's chain at the chosen root and pelvis turn.
     */
    function solve(
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
    ): readonly IAutoMovieVector3[] {
      const target = targets[limb];
      const blade: QuadrupedScapulaBone | undefined = target.blade;
      if (guide !== undefined) {
        const { turn, cannon, offset } = guide.limbs[limb];
        const joint = target.constraint.scapula ?? target.constraint.pelvis;
        const attachment = joint === undefined
          ? target.attachment
          : glenoidQuadrupedScapula(joint, turn);
        if (blade !== undefined && turn !== 0) turned[blade] = bar(blade, turn);
        const ankle = target.constraint.goal;
        const shift: number = target.adjustSwing ? offset : 0;
        const points = folds[limb].project(
          { ...attachment, y: attachment.y + height },
          { ...ankle, z: ankle.z + shift },
          { ...target.endpoint, z: target.endpoint.z + shift },
          turn,
          cannon,
          target.adjustSwing,
          "guided",
        );
        if (points !== undefined) return points;
        throw new RangeError(`The ${limb} cannot close its guided stance`);
      }
      const fitted: IQuadrupedForeSolution | undefined = fit.get(target);
      if (blade !== undefined && fitted !== undefined) {
        if (fitted.turn !== 0) turned[blade] = bar(blade, fitted.turn);
        return fitted.points;
      }
      const prepared: IQuadrupedLimbFold = target.prepared;
      const hip: IQuadrupedScapulaJoint | undefined = target.constraint.pelvis;
      const attachment: IAutoMovieVector3 =
        hip === undefined
          ? shoulder(target, height, turned)
          : glenoidQuadrupedScapula(hip, pelvis);
      const joint: IAutoMovieVector3 = {
        ...attachment,
        y: attachment.y + height,
      };
      const points = prepared.solve(
        joint,
        short(target, joint, coordinateScale),
      );
      if (hip === undefined) return points;
      const adjusted = folds[limb].fit(points, pelvis);
      if (adjusted === undefined)
        throw new RangeError(`The ${limb} has no fitted fold within the declared joint limits at this pelvis turn`);
      return adjusted;
    }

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

  /** The body's motions from neutral at the admitted root and axial pose. */
  function body(
    selection: IQuadrupedRidePoseSelection,
  ): ReturnType<typeof betweenQuadrupedRigDelta> {
    return betweenQuadrupedRigDelta(
      neutral.frames,
      pose.read(selection.frame, selection.axial).frames,
    );
  }
}
