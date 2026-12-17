import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCurve,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanMeetingLink } from "../meeting-contacts/prepareHumanMeetingLink";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import type { HumanCoupledSupportWalkRole } from "./HumanCoupledSupportWalkRole";
import { SUPPORT_WALK_DURATION } from "./SUPPORT_WALK_DURATION";
import { humanCoupledSupportedWalk } from "./humanCoupledSupportedWalk";
import { measureSupportRoute } from "./measureSupportRoute";
import { prepareSupportTranslation } from "./prepareSupportTranslation";
import { prepareSupportingDrape } from "./prepareSupportingDrape";
import { supportWalkHolds } from "./supportWalkHolds";

/** Admit the full cast and measure each pending performer's own route and arms. */
export function measureSupportPartners(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportWalk>,
  role: HumanCoupledSupportWalkRole,
  partners: readonly IAutoMovieMotionHumanActionContext.IPartner[],
  capture: (curve: IAutoMovieMotionHumanPreparedCurve) => void,
): IAutoMovieMotionHumanActionContext.IJointGroup {
  const cast = new Map(
    partners.map((partner) => [partner.role, partner.subject]),
  );
  cast.set(role, context.subject);
  return {
    action: (partner) => partner.role === "helped" ? "supportedWalk" : "supportingWalk",
    group: (entries) => {
      for (const { partner, context: pending } of entries) {
        const { role, subject } = partner;
        // Only parallel courses preserve the relative wrist frame when all
        // three walkers share the helped person's forward displacement.
        if ((pending.entry.posture.yaw - context.entry.posture.yaw) % 360 !== 0)
          return refuseHumanMotion({
            kind: "participant", axis: "roles", performer: subject, value: pending.entry.posture.yaw,
            reason: "the supported walk needs all three people facing the same way",
            fix: "align the three headings before the walk",
          }, pending.offset);
        const left = role === "helper";
        const params = pending.params as Partial<IAutoMovieMotionHumanCoupled.ISupportingWalk &
          IAutoMovieMotionHumanCoupled.ISupportedWalk>;
        const matches = role === "helped"
          ? params.helper === cast.get("helper") && params.second === cast.get("second")
          : (left || role === "second") && params.of === cast.get("helped") &&
            params.beside === cast.get(left ? "second" : "helper") &&
            params.side === (left ? "left" : "right");
        if (subject !== pending.subject || subject !== cast.get(role) || !matches ||
          (params.duration ?? SUPPORT_WALK_DURATION) !== (context.params.duration ?? SUPPORT_WALK_DURATION))
          return refuseHumanMotion({
            kind: "participant", axis: "roles", performer: subject, value: subject,
            reason: `${subject} is not entering this support walk as ${role}`,
            fix: "give the helped person and both helpers the same cast and matching sides",
          }, pending.offset);

      }
      const aided = entries.find(({ partner }) => partner.role === "helped")!.context as
        IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportedWalk>;
      // Prepare the draped wrist once on its own clock, before either helper's
      // approach. Its entry pose is independent of the time allowed to reach it.
      const { timing: _timing, ...local } = aided;
      const drawn = humanCoupledSupportedWalk(local);
      if (!drawn.success) return { ...drawn, value: null };
      const start = drawn.value.events.find(({ name }) => name === "walk")!.time;
      const read = prepareHumanBeneathObservation({ ...local, beneath: [drawn.value] }, drawn.value.end);
      const arrival = read(start);
      if (!arrival.success) return withContactWarnings(arrival, drawn);
      const pose = prepareAssembleHumanPosture(aided.body)(arrival.value).pose;
      const bones = preparePoseBones(aided.body)(pose);
      const demands: IAutoMovieMotionHumanActionContext.IJointDemand[] = [{
        subject: aided.subject,
        needs: [
          { name: "drape", least: start },
          { name: "walk", least: drawn.value.end - start },
        ],
      }];
      const roots: IAutoMovieMotionHumanPreparedCurve[] = [
        drawn.value.tracks.filter((track) => track.type === "root").at(-1)!.position,
      ];
      const warnings: IAutoMovieMotionError[] = [...(drawn.warnings ?? []), ...(arrival.warnings ?? [])];
      for (const { partner, context } of entries) {
        if (partner.role === "helped") continue;
        const helper = context as IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportingWalk>;
        const route = measureSupportRoute(helper);
        if (!route.success) return withContactWarnings(route, { warnings });
        const walk = route.value.walk;
        if (!walk.success)
          return withContactWarnings({ ...walk, value: null }, { warnings }, route);
        const clock = AutoMovieMotionHumanPhases.sequenceResult(helper, {
          phases: [
            { name: "drape", length: start, fixed: true },
            { name: "walk", length: walk.value.end, fixed: true },
          ],
        });
        if (!clock.success)
          return withContactWarnings(clock, { warnings }, route, walk);
        const gait = route.value.place({ phases: clock.value, start: "walk", end: "end" });
        if (!gait.success)
          return withContactWarnings({ ...gait, value: null }, { warnings }, route, walk, clock);
        roots.push(gait.value.tracks.filter((track) => track.type === "root").at(-1)!.position);
        const frozen: typeof helper = {
          ...helper,
          performer: (subject) => subject === aided.subject
            ? { ...helper.performer(subject), prepareBones: () => () => bones }
            : helper.performer(subject),
        };
        const link = prepareHumanMeetingLink(frozen, {
          partner: aided.subject, phases: clock.value, role: "lead",
          holds: supportWalkHolds(helper.params.side), start: "walk",
        });
        if (!link.success)
          return withContactWarnings({ ...link, value: null }, { warnings }, route, walk, clock);
        const motion: IAutoMovieMotionHumanPrepared = { ...link.value, end: clock.value.end, interrupts: {} };
        const drape = prepareSupportingDrape(frozen, motion, start, "measure");
        if (!drape.success)
          return withContactWarnings(drape, { warnings }, route, walk, clock, link);
        warnings.push(...(route.warnings ?? []), ...(walk.warnings ?? []),
          ...(clock.warnings ?? []), ...(link.warnings ?? []), ...(drape.warnings ?? []));
        demands.push({
          subject: helper.subject,
          needs: [
            { name: "drape", least: drape.value.duration },
            { name: "walk", least: walk.value.end },
          ],
        });
      }
      capture(prepareSupportTranslation(roots));
      return { success: true, value: demands, ...(warnings.length ? { warnings } : {}) };
    },
  };
}
