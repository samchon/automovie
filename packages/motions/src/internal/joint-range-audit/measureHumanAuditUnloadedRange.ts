import { AutoMovieEngineAnkleDorsiflexion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditRange,
  IAutoMoviePose,
} from "@automovie/interface";

import { readHumanAuditContactWindows } from "../floor-contact-audit/readHumanAuditContactWindows";
import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";
import { prepareHumanAuditUnloadedBears } from "./prepareHumanAuditUnloadedBears";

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
  const bearsLeft: (t: number) => boolean = prepareHumanAuditUnloadedBears(
    motion,
    plants,
    "leftFoot",
  );
  const bearsRight: (t: number) => boolean = prepareHumanAuditUnloadedBears(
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
