import { AutoMovieEngineAnkleDorsiflexion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditRange,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareHumanAuditWindowHold } from "../floor-contact-audit/prepareHumanAuditWindowHold";
import { readHumanAuditContactWindows } from "../floor-contact-audit/readHumanAuditContactWindows";
import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";

/** Check the unloaded ankle only while its foot carries no declared plant. */
export function measureHumanAuditUnloadedRange(
  motion: IAutoMovieMotionHumanAuditMotion,
  posed: IAutoMovieMotionHumanAuditRange.IPosed,
  subject: string,
  rate: number = 24,
): IAutoMovieMotionHumanAuditRange.IResult {
  const out: IAutoMovieMotionHumanAuditRange.IResult = {
    overshoot: { value: 0, time: 0, where: "none" },
    share: 0,
  };
  const times: number[] = readHumanAuditSampleTimes(
    0,
    posed.end,
    rate,
  );
  const plants: IAutoMovieMotionHumanAuditMotion.IWindow[] =
    readHumanAuditContactWindows(motion, subject).filter(
      (w: IAutoMovieMotionHumanAuditMotion.IWindow): boolean =>
        w.contact.kind === "plant" ||
        w.contact.kind === "pivot" ||
        w.contact.kind === "bear",
    );
  const bearsLeft: (t: number) => boolean = prepareBears(
    motion,
    plants,
    "leftFoot",
  );
  const bearsRight: (t: number) => boolean = prepareBears(
    motion,
    plants,
    "rightFoot",
  );
  const poseAt: (t: number) => IAutoMoviePose = posed.pose(subject);
  let past: number = 0;
  for (const t of times) {
    // The reading concerns only a foot that bears nothing, so an instant
    // where the plants bear both feet reads no pose.
    const left: boolean = bearsLeft(t);
    const right: boolean = bearsRight(t);
    if (left && right) continue;
    let faulted: boolean = false;
    for (const joint of poseAt(t).joints) {
      if (joint.bone !== "leftFoot" && joint.bone !== "rightFoot") continue;
      if (joint.bone === "leftFoot" ? left : right) continue;
      const flexion: number = joint.flexion ?? 0;
      const value: number =
        flexion - AutoMovieEngineAnkleDorsiflexion.unloaded;
      if (value <= 0) continue;
      faulted = true;
      if (value > out.overshoot.value)
        out.overshoot = {
          value,
          time: t,
          where: `${joint.bone} flexion unloaded`,
        };
    }
    if (faulted) past++;
  }
  out.share = past / times.length;
  return out;
}

/** A plant holds this second if any window for the foot holds it. */
function prepareBears(
  motion: IAutoMovieMotionHumanAuditMotion,
  plants: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
  part: "leftFoot" | "rightFoot",
): (t: number) => boolean {
  const holds: readonly ((t: number) => boolean)[] = plants
    .filter(
      (w: IAutoMovieMotionHumanAuditMotion.IWindow): boolean =>
        w.contact.part === part,
    )
    .map(
      (w: IAutoMovieMotionHumanAuditMotion.IWindow): ((t: number) => boolean) =>
        prepareHumanAuditWindowHold(motion, w),
    );
  return (t: number): boolean =>
    holds.some((held: (t: number) => boolean): boolean => held(t));
}
