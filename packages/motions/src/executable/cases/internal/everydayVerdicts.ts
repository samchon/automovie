import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootSockets } from "../../../internal/foot-support/prepareHumanFootSockets";
import { prepareReadHumanFoot } from "../../../internal/foot-support/prepareReadHumanFoot";
import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import { FootSlip } from "../FootSlip";

/*
 * The numeric checks the everyday capture cases report beside their sheets,
 * measured on the displayed poses the sheets draw: foot slip and the foot's
 * height off the floor in the plant windows, a joint's travel per frame,
 * range-of-motion overshoot, and a bounded distance.
 */
export namespace everydayVerdicts {
  /*
   * The largest slip of a planted foot within any plant window, metres, and
   * where it happens, by the rule of FootSlip on the 24 Hz grid. A plant
   * may stand on something raised (a step), so no floor height is asked of the
   * contact here.
   * Parameter performance: The performance.
   * Parameter subject: The person.
   * Parameter body: The person's body.
   * Returns: Metres, with the action, the foot and the film second of the worst
   * slip.
   */
  export function slip(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
  ): IGroundedWorst {
    let worst: IGroundedWorst = { value: 0, where: "none" };
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones(subject);
    const sockets: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanFootSockets>
    > = {
      left: prepareHumanFootSockets(body, "left"),
      right: prepareHumanFootSockets(body, "right"),
    };
    for (const plant of plants(performance, subject)) {
      const anchors: FootSlip.Anchors = {};
      for (let t: number = plant.start; t <= plant.end + 1e-9; t += 1 / 24) {
        const value: number = FootSlip.drift(
          anchors,
          FootSlip.contact(sockets[plant.side](bonesOf(t))),
        );
        if (value > worst.value)
          worst = {
            value,
            where: `${plant.action} ${plant.part} at ${t.toFixed(2)} s`,
          };
      }
    }
    return worst;
  }

  /*
   * The farthest a foot planted on the ground is from the floor within any of
   * its plant windows, metres, and where it happens: the height of the sole
   * point FootSlip reads as the contact, above or below zero, on the 24
   * Hz grid. A plant on something raised is not read.
   * Parameter performance: The performance.
   * Parameter subject: The person.
   * Parameter body: The person's body.
   * Returns: Metres, with the action, the foot and the film second of the worst
   * height.
   */
  export function grounded(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
  ): IGroundedWorst {
    let worst: IGroundedWorst = { value: 0, where: "none" };
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones(subject);
    const sockets: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanFootSockets>
    > = {
      left: prepareHumanFootSockets(body, "left"),
      right: prepareHumanFootSockets(body, "right"),
    };
    for (const plant of plants(performance, subject)) {
      if (plant.ground === false) continue;
      for (let t: number = plant.start; t <= plant.end + 1e-9; t += 1 / 24) {
        const value: number = Math.abs(
          FootSlip.contact(sockets[plant.side](bonesOf(t))).point.y,
        );
        if (value > worst.value)
          worst = {
            value,
            where: `${plant.action} ${plant.part} at ${t.toFixed(2)} s`,
          };
      }
    }
    return worst;
  }

  /*
   * The farthest a bone's joint travels in one frame of the 24 Hz grid between
   * two film seconds, metres: a speed limit read on displayed poses.
   * Parameter performance: The performance.
   * Parameter subject: The person.
   * Parameter bone: The bone.
   * Parameter start: Film seconds.
   * Parameter end: Film seconds.
   * Returns: Metres per 1/24 s.
   */
  export function travel(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    bone: AutoMovieHumanoidBone,
    start: number,
    end: number,
  ): number {
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones(subject);
    const index: number = AutoMovieEngineBoneIndex[bone];
    function at(t: number): IAutoMovieVector3 {
      return bonesOf(t)[index]!.worldPosition;
    }
    let worst: number = 0;
    for (let t: number = start; t + 1 / 24 <= end + 1e-9; t += 1 / 24) {
      const a: IAutoMovieVector3 = at(t);
      const b: IAutoMovieVector3 = at(t + 1 / 24);
      worst = Math.max(worst, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z));
    }
    return worst;
  }

  /*
   * The largest range-of-motion overshoot of any joint over the performance,
   * degrees.
   * Parameter performance: The performance.
   * Parameter subject: The person.
   * Returns: Degrees; zero when every joint stays inside its range.
   */
  export function overshoot(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
  ): number {
    let worst: number = 0;
    const poseOf: ReturnType<typeof performance.pose> =
      performance.pose(subject);
    const score: (joint: IAutoMovieJointPose) => number = prepareOvershoot();
    for (let t: number = 0; t <= performance.end + 1e-9; t += 1 / 24)
      for (const joint of poseOf(t).joints as IAutoMovieJointPose[])
        worst = Math.max(worst, score(joint));
    return worst;
  }

  /*
   * The range-of-motion overshoot of one joint, each bone's range prepared once.
   * Returns: The reader of a joint's overshoot against its bone's default range,
   * degrees; zero for a bone with no range.
   */
  export function prepareOvershoot(): (joint: IAutoMovieJointPose) => number {
    const scores: Partial<
      Record<AutoMovieHumanoidBone, (joint: IAutoMovieJointPose) => number>
    > = {};
    for (const [bone, constraint] of Object.entries(
      AutoMovieEngineDefaultHumanoidRom,
    ) as [AutoMovieHumanoidBone, IAutoMovieJointConstraint | undefined][])
      scores[bone] = AutoMovieEngineKinematics.prepareJointRomOvershoot(
        bone,
        constraint ?? null,
      );
    return (joint: IAutoMovieJointPose): number =>
      scores[joint.bone]?.(joint) ?? 0;
  }

  /*
   * The margin of stability at a film second (Hof, Gazendam and Sinke 2005):
   * the extrapolated centre of mass, the engine's whole-body centre plus its
   * velocity (a central difference over 1/240 s) over the pendulum's
   * eigenfrequency with a length of 1.34 hip heights, measured to the edge of
   * the hull of both feet's heel, ball and toe points; positive inside.
   * Parameter performance: The performance.
   * Parameter subject: The person.
   * Parameter body: The person's body.
   * Returns: The reader of the margin at a film second, metres.
   */
  export function prepareStability(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
  ): (t: number) => number {
    const model: IAutoMovieResolveCenterOfMass.IModel =
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMass(
        body.skeleton,
        body.profile,
      );
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones(subject);
    const place: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
      model,
    );
    const extrapolate: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate(
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
        body.measure.hipHeight,
      ),
    );
    const readFoot: ReturnType<typeof prepareReadHumanFoot> =
      prepareReadHumanFoot(body);
    function com(at: number): IAutoMovieVector3 {
      return place(bonesOf(at));
    }
    const h: number = 1 / 240;
    return (t: number): number => {
      const a: IAutoMovieVector3 = com(t - h);
      const b: IAutoMovieVector3 = com(t + h);
      const velocity: IAutoMovieVector3 = {
        x: (b.x - a.x) / (2 * h),
        y: (b.y - a.y) / (2 * h),
        z: (b.z - a.z) / (2 * h),
      };
      return AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(
        readFoot(bonesOf(t)).base(),
      )(extrapolate(com(t), velocity));
    };
  }

  /*
   * A verdict that a measured value stays within a limit.
   * Parameter name: The check.
   * Parameter value: The measure.
   * Parameter limit: The limit.
   * Parameter unit: `mm` (value in metres, shown in millimetres) or `deg`.
   * Returns: The verdict.
   */
  export function within(
    name: string,
    value: number,
    limit: number,
    unit: WithinUnit,
  ): IMotionCaptureCase.IVerdict {
    function show(v: number): string {
      return unit === "mm"
        ? `${(v * 1000).toFixed(1)} mm`
        : `${v.toFixed(2)} deg`;
    }
    return {
      name,
      passed: value <= limit,
      detail: `${show(value)} (limit ${show(limit)})`,
    };
  }

  /*
   * The standard checks of a performance: foot slip at most 5 mm and no
   * range-of-motion overshoot.
   * Parameter performance: The performance.
   * Parameter subject: The person.
   * Parameter body: The person's body.
   * Returns: The verdicts.
   */
  export function standard(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
  ): IMotionCaptureCase.IVerdict[] {
    const slipped = slip(performance, subject, body);
    const verdict: IMotionCaptureCase.IVerdict = within(
      `${subject} foot slip`,
      slipped.value,
      0.005,
      "mm",
    );
    return [
      { ...verdict, detail: `${verdict.detail}, worst in ${slipped.where}` },
      within(
        `${subject} ROM overshoot`,
        overshoot(performance, subject),
        1e-6,
        "deg",
      ),
    ];
  }
}

/*
 * The alternatives of `WithinUnit`'s site.
 */
type WithinUnit = "mm" | "deg";

/*
 * The record of `IGroundedWorst`'s site.
 */
type IGroundedWorst = { value: number; where: string };

/*
 * The alternatives of `PlantPart`'s site.
 */
type PlantPart = "leftFoot" | "rightFoot";

/*
 * A foot's plant window in film seconds, clipped to its action's own span.
 */
interface IPlant {
  action: string;
  part: PlantPart;
  side: AutoMovieHumanSide;
  start: number;
  end: number;
  ground: boolean;
}

/*
 * Every foot plant window of a person's performance.
 */
function plants(
  performance: IAutoMovieMotionHumanPerformance.IView,
  subject: string,
): IPlant[] {
  const out: IPlant[] = [];
  for (const segment of performance.segments(subject))
    for (const contact of segment.motion.contacts) {
      if (
        contact.kind !== "plant" ||
        (contact.part !== "leftFoot" && contact.part !== "rightFoot")
      )
        continue;
      out.push({
        action: segment.name,
        part: contact.part,
        side: contact.part === "leftFoot" ? "left" : "right",
        start: Math.max(
          segment.entryTime,
          segment.offset + contact.start * segment.motion.end,
        ),
        end: Math.min(
          segment.end,
          segment.offset + contact.end * segment.motion.end,
        ),
        ground: contact.support?.kind === "ground",
      });
    }
  return out;
}
