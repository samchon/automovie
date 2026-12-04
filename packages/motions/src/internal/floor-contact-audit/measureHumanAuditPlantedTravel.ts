import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanGroundFrame } from "../../law/internal/prepareHumanGroundFrame";
import { readHumanAuditContactWindows } from "./readHumanAuditContactWindows";
import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";
import { prepareHumanAuditHeldSole } from "./prepareHumanAuditHeldSole";
import type { IHumanAuditHeldSole } from "./IHumanAuditHeldSole";

/** Read slip in the support frame or lift from the stationary surface. */
export function measureHumanAuditPlantedTravel(
  metric: "slip" | "lift",
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  body: IAutoMovieMotionHumanBody,
  rate: number = 24,
): IAutoMovieMotionHumanAuditMeasure {
  const height: boolean = metric === "lift";
  let worst: IAutoMovieMotionHumanAuditMeasure = {
    value: 0,
    time: 0,
    where: "none",
  };
  const times: number[] = readHumanAuditSampleTimes(
    0,
    motion.end,
    rate,
  );
  for (const window of readHumanAuditContactWindows(
    motion,
    subject,
  )) {
    const part: string = window.contact.part;
    const surface: IAutoMovieMotionHumanContactWindow.ISupport =
      window.contact.support;
    const inclined: boolean = surface.kind === "ground" && surface.frame !== undefined;
    if (
      (window.contact.kind !== "plant" && !(height && inclined && window.contact.kind === "pivot")) ||
      (part !== "leftFoot" && part !== "rightFoot")
    )
      continue;
    if (height && surface.kind !== "ground") continue;
    const elevation: number =
      surface.kind === "ground" ? (surface.height ?? 0) : 0;
    const ground: ((point: IAutoMovieVector3) => IAutoMovieVector3) | undefined =
      surface.kind === "ground" && surface.frame !== undefined
        ? AutoMovieEngineRigidTransform.prepareLocalPoint(
            prepareHumanGroundFrame(surface),
          )
        : undefined;
    // Slip is read in the support's frame: each anchor is kept in it.
    let heel: IAutoMovieVector3 | undefined;
    let ball: IAutoMovieVector3 | undefined;
    let toe: IAutoMovieVector3 | undefined;
    let point: IAutoMovieVector3 | undefined;
    const held: (
      bones: IAutoMovieResolvedBones,
    ) => IHumanAuditHeldSole =
      prepareHumanAuditHeldSole(
        body,
        part === "leftFoot" ? "left" : "right",
        window.contact.socket,
        ground === undefined ? undefined : (point): number => ground(point).y,
      );
    const frame: ((t: number) => IAutoMovieRigidTransform) | null =
      surface.kind === "ground" || motion.support === undefined
        ? null
        : motion.support(surface);
    const bonesAt: (t: number) => IAutoMovieResolvedBones =
      motion.bones(subject);
    for (const t of [
      window.start,
      ...times.filter(
        (time: number): boolean => time > window.start && time < window.end,
      ),
      ...(window.end > window.start ? [window.end] : []),
    ]) {
      const bones: IAutoMovieResolvedBones = bonesAt(t);
      const contact: IHumanAuditHeldSole =
        held(bones);
      const fixed: IAutoMovieVector3 | undefined = ground?.(contact.point);
      let value: number = Math.abs(fixed?.y ?? (contact.point.y - elevation));
      if (!height) {
        const carrier: IAutoMovieRigidTransform | null =
          frame === null ? null : frame(t);
        const local: IAutoMovieVector3 =
          carrier === null
            ? (fixed ?? contact.point)
            : AutoMovieEngineQuaternion.rotateVector(
                AutoMovieEngineQuaternion.inverse(carrier.rotation),
                AutoMovieEngineVector3.subtract(
                  contact.point,
                  carrier.position,
                ),
              );
        let anchor: IAutoMovieVector3;
        switch (contact.key) {
          case "heel":
            heel ??= local;
            anchor = heel;
            break;
          case "ball":
            ball ??= local;
            anchor = ball;
            break;
          case "toe":
            toe ??= local;
            anchor = toe;
            break;
          case "contact":
            point ??= local;
            anchor = point;
            break;
        }
        const stood: IAutoMovieVector3 =
          carrier === null
            ? anchor
            : AutoMovieEngineVector3.add(
                carrier.position,
                AutoMovieEngineQuaternion.rotateVector(
                  carrier.rotation,
                  anchor,
                ),
              );
        const measured: IAutoMovieVector3 = fixed ?? contact.point;
        value = Math.hypot(measured.x - stood.x, measured.z - stood.z);
      }
      if (value > worst.value)
        worst = { value, time: t, where: `${window.action} ${part}` };
    }
  }
  return worst;
}
