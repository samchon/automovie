import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionJointTiming,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { IMotionLocomotion } from "../motion-compiler/composition/IMotionLocomotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { HumanCoupledSupportWalkRole } from "./HumanCoupledSupportWalkRole";
import type { IPreparedSupportWalk } from "./IPreparedSupportWalk";
import type { SupportWalkInstant } from "./SupportWalkInstant";
import { measureSupportPartners } from "./measureSupportPartners";
import { measureSupportRoute } from "./measureSupportRoute";

// An agreement owns the compiled displacement, never the actions that
// produced it. A failed or rolled-back record cannot supply the next walk.
const translations = new WeakMap<IAutoMovieMotionJointTiming, IAutoMovieMotionHumanPreparedCurve>();

/**
 * One role's clock and walk in a supported walk. The arms are drawn and taken
 * over `drape`, which every role agrees as the longest any of them needs
 * (`IAutoMovieMotionHumanActionContext.timing`; its own need alone outside a
 * performance). From `walk` the role walks straight ahead along its entry
 * heading without arm swing. Each covers the nominal distance in the
 * longest planned walk time so the four hand contacts end together.
 *
 * @param context The role's context; its entry stands on the floor.
 * @param role The role.
 * @param partners The other two roles.
 * @param need The seconds this role's arms need to reach their holds.
 * @returns The phases and walk, or the admission findings with the locally
 *   prepared walk when one exists.
 */
export function prepareSupportWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportWalk>,
  role: HumanCoupledSupportWalkRole,
  partners: readonly IAutoMovieMotionHumanActionContext.IPartner[],
  need: number,
): IAutoMovieResult<IPreparedSupportWalk, IAutoMovieMotionError, IPreparedSupportWalk | null> {
  const measured = measureSupportRoute(context);
  if (!measured.success) return measured;
  const { walk: locomotion, place }: IMotionLocomotion = measured.value;
  if (!locomotion.success && locomotion.value === null)
    return withContactWarnings({ ...locomotion, value: null }, measured);
  const planned: IAutoMovieMotionHumanStep.IPreparedLocomotion = locomotion.value!;
  let prepared: IAutoMovieMotionHumanPreparedCurve | undefined;
  const agreed: ReturnType<NonNullable<typeof context.timing>> | undefined = locomotion.success
    ? context.timing?.(
        "supportWalk",
        role,
        partners,
        [
          { name: "drape", least: need },
          { name: "walk", least: planned.end },
        ],
        measureSupportPartners(context, role, partners, (curve) => {
          prepared = curve;
        }),
      )
    : undefined;
  if (agreed?.success === false)
    return withContactWarnings(agreed, measured, locomotion);
  const drape: number =
    agreed === undefined ? need : agreed.value.phases[0]!.end - context.offset;
  const phase = agreed?.value.phases[1];
  // Agreement adds the longest duration to an absolute film time. Keep
  // the original operand when it reaches that very endpoint. Subtraction
  // can otherwise lose a bit and make the winning route refuse itself.
  const travel: number = !phase || phase.start + planned.end === phase.end
    ? planned.end
    : phase.end - phase.start;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<SupportWalkInstant>> =
    AutoMovieMotionHumanPhases.sequenceResult<SupportWalkInstant>(context, {
      phases: [
        { name: "drape", length: drape, fixed: true },
        { name: "walk", length: travel, fixed: true },
      ],
    });
  if (!clock.success) return withContactWarnings({
    ...clock, errors: [...(locomotion.success ? [] : locomotion.errors), ...clock.errors],
  }, measured, locomotion, agreed);
  const phases: IAutoMovieMotionHumanPhases<SupportWalkInstant> = clock.value;
  const translation = prepared ?? (agreed && translations.get(agreed.value));
  let sharedPosition: IAutoMovieMotionHumanPreparedCurve | undefined;
  if (translation) {
    const { x, y, z } = context.entry.posture.root;
    const coefficients = [...translation.coefficients];
    const width = translation.degree + 1;
    for (let i = 0; i < coefficients.length; i += 3 * width) {
      coefficients[i]! += x;
      coefficients[i + width]! += y;
      coefficients[i + 2 * width]! += z;
    }
    sharedPosition =
      { ...translation, times: translation.times.map((time) => time + drape), coefficients };
  }
  const walk: ReturnType<IMotionLocomotion["place"]> = place<SupportWalkInstant>(
    {
      phases,
      start: "walk",
      end: "end",
      ...(sharedPosition ? { sharedPosition } : {}),
    },
  );
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(measured.warnings ?? []),
    ...(locomotion.warnings ?? []),
    ...(agreed?.warnings ?? []),
    ...(clock.warnings ?? []),
    ...(walk.warnings ?? []),
  ];
  const notes: Pick<ReturnType<typeof prepareSupportWalk>, "warnings"> = warnings.length === 0
    ? {}
    : { warnings };
  if (walk.success) {
    if (prepared && agreed) translations.set(agreed.value, prepared);
    return { success: true, value: { phases, walk: walk.value }, ...notes };
  }
  return {
    success: false,
    value: walk.value === null ? null : { phases, walk: walk.value },
    errors: walk.errors,
    ...notes,
  };
}
