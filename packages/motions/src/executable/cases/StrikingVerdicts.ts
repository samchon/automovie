import { AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanStrikingRecord,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanContactSeconds } from "../../internal/human-contact-windows/humanContactSeconds";
import {
  prepareAuthoredLimbPoint,
} from "../../internal/prepared-track-sampling/prepareAuthoredLimbPoint";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { StrikingLimb } from "./StrikingLimb";
import { prepareStrikingVerdictsGap } from "./prepareStrikingVerdictsGap";

/**
 * Every verdict of one strike.
 * Parameter strike: The strike.
 * Returns: The contact (or extension), penetration, support slip, range of
 * motion and, for a kick, leg goal verdicts.
 */
export function StrikingVerdicts(
  strike: StrikingVerdicts.IStrike,
): IMotionCaptureCase.IVerdict[] {
  return [
    StrikingVerdicts.contact(strike),
    StrikingVerdicts.penetration(strike),
    StrikingVerdicts.slip(strike),
    StrikingVerdicts.rangeOfMotion(strike),
    ...(strike.segment.name === "kick" ? [StrikingVerdicts.goal(strike)] : []),
  ];
}

/**
 * The verdicts of a displayed strike, each measured on the shown bones against
 * the action's own goal, each able to fail and each printing its bound.
 *
 * - Contact: a strike meant to hit stops with its limb within 15 mm of the other
 *   body's surface, on a part of a declared class when the scenario declares
 *   one; a declared miss never stops and stays clear of the other body up to
 *   its peak; a feint stays clear of it up to its shown peak or stops on the
 *   guard within 15 mm of its surface; a graze passes within -10 to +15 mm of
 *   it; a
 *   strike cut before its contact never stops; a strike the reach solve
 *   declared short stands only when its target lay beyond the bare limb's
 *   length from its root at the launch.
 * - Extension, for a strike at no body: at its peak the limb's surface lies
 *   within 15 mm of the planned point, or, when that point lay beyond the bare
 *   limb's length L from the root, no farther from it than that shortfall plus
 *   a tenth of L.
 * - Penetration: the limb never sinks more than 10 mm into the other body,
 *   sampled at 96 Hz.
 * - Support slip: the ball of every planted or pivoting foot stays within 5 mm
 *   over its window, sampled at 48 Hz.
 * - Range of motion: no displayed joint leaves its limits.
 * - Leg goal, for a kick: the displayed ankle meets the plan's ankle goal within
 *   2 mm from the launch to the stop or the peak.
 * - Defence: the defend plan's read, set and contact events class as the declared
 *   outcome.
 * - Refusal: a redirect after the chamber key is refused as an illegal cut.
 */
export namespace StrikingVerdicts {
  /*
   * What part of a body a strike met.
   */
  export type Class = "guard" | "head" | "trunk" | "leg";

  /*
   * The part of a segment its event seconds and peak are read from.
   */
  export type ITimed = Pick<IAutoMovieMotionHumanSegment, "offset" | "end"> & {
    /*
     * The prepared motion's events, end and decisive event.
     */
    motion: Pick<
      IAutoMovieMotionHumanSegment["motion"],
      "events" | "end" | "decisive"
    >;
  };

  /*
   * The declared outcome a strike's parameters carry: a feint share, or the
   * declared accuracy.
   */
  export interface IDeclared {
    /*
     * A feint's share of the delivery, in (0, 1); none for a committed strike.
     */
    feint?: number;

    /*
     * The declared accuracy (`hit`, `graze` or `miss`).
     */
    accuracy?: unknown;
  }

  /*
   * One displayed strike under audit.
   */
  export interface IStrike {
    /*
     * The performance it was shown in.
     */
    performance: IAutoMovieMotionHumanPerformance.IView;

    /*
     * The striker's subject id.
     */
    id: string;

    /*
     * The striker's body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The other person, when there is one.
     */
    other: IStrikeOther | undefined;

    /*
     * The strike's segment.
     */
    segment: IAutoMovieMotionHumanSegment;

    /*
     * The end joint that carries it.
     */
    limb: StrikingLimb.End;

    /*
     * What the strike decided; undefined when its plan records nothing.
     */
    record: IAutoMovieMotionHumanStrikingRecord.IRecord | undefined;

    /*
     * The film second the limb stopped on a surface, if it did.
     */
    stop: number | undefined;

    /*
     * The part classes the scenario declares the strike meets; any when
     * undefined.
     */
    meets: readonly Class[] | undefined;
  }

  /*
   * The film second of a segment's named event.
   * Parameter segment: The segment.
   * Parameter event: The event's name.
   * Returns: The second, or undefined when the plan has no such event.
   */
  export function at(segment: ITimed, event: string): number | undefined {
    const time: number | undefined = segment.motion.events.find(
      (e: IAutoMovieMotionHumanSegment["motion"]["events"][number]): boolean =>
        e.name === event,
    )?.time;
    return time === undefined ? undefined : segment.offset + time;
  }

  /*
   * The film second a strike shows its peak: its planned contact, else its
   * `shown` or `chamber` event, else its end, and never after its end.
   * Parameter segment: The strike's segment.
   * Returns: The second.
   */
  export function peak(segment: ITimed): number {
    const contact: number | undefined = humanContactSeconds({
      contact: segment.motion.decisive,
      events: segment.motion.events,
    });
    return Math.min(
      segment.end,
      contact !== undefined
        ? segment.offset + contact
        : (at(segment, "shown") ?? at(segment, "chamber") ?? segment.end),
    );
  }

  /*
   * The class of a body part by its bone: the head and the neck are the head,
   * the pelvis and the spine the trunk, the thigh, the shank and the foot the
   * leg, and the shoulder girdle, the arm, the hand and its digits the guard.
   * Parameter bone: The bone.
   * Returns: Its class.
   */
  export function classify(bone: AutoMovieHumanoidBone): Class {
    if (/^(head|neck|jaw)$|Eye$/.test(bone)) return "head";
    if (/^(hips|spine|chest|upperChest)$/.test(bone)) return "trunk";
    if (/(UpperLeg|LowerLeg|Foot|Toes)$/.test(bone)) return "leg";
    return "guard";
  }

  /*
   * What a strike met against what it declared.
   * Parameter strike: The strike.
   * Returns: The contact verdict, or the extension verdict when there is no
   * other body.
   */
  export function contact(strike: IStrike): IMotionCaptureCase.IVerdict {
    const g: IAutoMovieMotionHumanSegment = strike.segment;
    const name: string = `${strike.id} ${g.id} contact`;
    const params: StrikingVerdicts.IDeclared = g.params;
    const landing: number | undefined = humanContactSeconds({
      contact: g.motion.decisive,
      events: g.motion.events,
    });
    const gapAt: ReturnType<typeof prepareStrikingVerdictsGap> =
      prepareStrikingVerdictsGap(strike);
    if (landing !== undefined && g.end < g.offset + landing - 1e-9)
      return {
        name,
        passed: strike.stop === undefined,
        detail:
          strike.stop === undefined
            ? "cut before its contact and met nothing"
            : `cut before its contact but stopped at ${strike.stop.toFixed(3)} s`,
      };
    if (strike.other === undefined) return extension(strike);
    const declared: ContactDeclared =
      params.feint !== undefined
        ? "feint"
        : params.accuracy === "miss" || params.accuracy === "graze"
          ? params.accuracy
          : undefined;
    if (declared !== undefined) {
      let closest: StrikingLimb.IGap & IPenetrationDeepest = {
        ...gapAt(g.entryTime),
        time: g.entryTime,
      };
      const until: number = peak(g);
      for (let t: number = g.entryTime; t <= until + 1e-9; t += 1 / 96) {
        const now: StrikingLimb.IGap = gapAt(t);
        if (now.distance < closest.distance) closest = { ...now, time: t };
      }
      const measured: string = `closest ${(1000 * closest.distance).toFixed(1)} mm from ${closest.bone ?? "nothing"} (${closest.part}) at ${closest.time.toFixed(3)} s${strike.stop === undefined ? "" : `, stopped at ${strike.stop.toFixed(3)} s`}`;
      return declared === "graze"
        ? {
            name,
            passed: closest.distance >= -SINK && closest.distance <= TOUCH,
            detail: `a graze, ${measured}; bound -10 to +15 mm`,
          }
        : declared === "feint" && strike.stop !== undefined
          ? ((): IMotionCaptureCase.IVerdict => {
              // A feint stopped where a guard stood in its line.
              const touch: StrikingLimb.IGap = gapAt(strike.stop!);
              const met: Class | undefined =
                touch.bone === undefined ? undefined : classify(touch.bone);
              return {
                name,
                passed: met === "guard" && Math.abs(touch.distance) <= TOUCH,
                detail: `a feint, met ${touch.bone ?? "nothing"} (${met ?? "none"}) with its ${touch.part} at ${strike.stop!.toFixed(3)} s, gap ${(1000 * touch.distance).toFixed(1)} mm; bound 15 mm on the guard`,
              };
            })()
          : {
              name,
              passed: strike.stop === undefined && closest.distance > 0,
              detail: `a ${declared}, ${measured}; bound no stop and above 0 mm`,
            };
    }
    const record: IAutoMovieMotionHumanStrikingRecord.IRecord | undefined =
      strike.record;
    if (strike.stop === undefined && record?.status === "short") {
      const length: number = StrikingLimb.length(
        strike.body,
        strike.limb,
        g.name === "knee",
      );
      const root: IAutoMovieVector3 = strike.performance.bones(strike.id)(
        g.entryTime,
      )[AutoMovieGeometryBoneIndex[StrikingLimb.root(strike.limb)]]!
        .worldPosition;
      const beyond: number =
        AutoMovieGeometryVector3.length(
          AutoMovieGeometryVector3.subtract(record.planned, root),
        ) - length;
      return {
        name,
        passed: beyond > 0,
        detail: `declared beyond reach by ${(1000 * AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(record.planned, record.reached))).toFixed(0)} mm; the target lies ${(1000 * Math.abs(beyond)).toFixed(0)} mm ${beyond > 0 ? "beyond" : "within"} the bare limb's ${(1000 * length).toFixed(0)} mm from its root; bound beyond`,
      };
    }
    if (strike.stop === undefined)
      return {
        name,
        passed: false,
        detail: `declared to hit but met nothing${
          record === undefined
            ? ""
            : ` (solve ${record.status}; the limb at its peak lies ${(1000 * gapAt(peak(g)).distance).toFixed(1)} mm from the other body)`
        }`,
      };
    const touch: StrikingLimb.IGap = gapAt(strike.stop);
    const met: Class | undefined =
      touch.bone === undefined ? undefined : classify(touch.bone);
    const allowed: boolean =
      strike.meets === undefined ||
      (met !== undefined && strike.meets.includes(met));
    return {
      name,
      passed: Math.abs(touch.distance) <= TOUCH && allowed,
      detail: `met ${touch.bone ?? "nothing"} (${met ?? "none"}) with its ${touch.part} at ${strike.stop.toFixed(3)} s, gap ${(1000 * touch.distance).toFixed(1)} mm; bound 15 mm on ${strike.meets === undefined ? "any part" : strike.meets.join(" or ")}`,
    };
  }

  /*
   * How near a strike at no body comes to its planned point at its peak.
   * Parameter strike: The strike.
   * Returns: The extension verdict.
   */
  export function extension(strike: IStrike): IMotionCaptureCase.IVerdict {
    const g: IAutoMovieMotionHumanSegment = strike.segment;
    const name: string = `${strike.id} ${g.id} extension`;
    const record: IAutoMovieMotionHumanStrikingRecord.IRecord | undefined =
      strike.record;
    if (record === undefined)
      return { name, passed: false, detail: "the plan records no aim" };
    const second: number = peak(g);
    const bonesOf: ReturnType<typeof strike.performance.bones> =
      strike.performance.bones(strike.id);
    const reach: number = Math.min(
      ...StrikingLimb.prepareCapsules(strike.body, strike.limb)(
        bonesOf(second),
      ).map((c: StrikingLimb.ICapsule): number =>
        StrikingLimb.surface(record.planned, c),
      ),
    );
    const length: number = StrikingLimb.length(
      strike.body,
      strike.limb,
      g.name === "knee",
    );
    const root: IAutoMovieVector3 = strike.performance.bones(strike.id)(
      g.entryTime,
    )[AutoMovieGeometryBoneIndex[StrikingLimb.root(strike.limb)]]!.worldPosition;
    const beyond: number =
      AutoMovieGeometryVector3.length(
        AutoMovieGeometryVector3.subtract(record.planned, root),
      ) - length;
    const bound: number = beyond <= 0 ? TOUCH : beyond + 0.1 * length;
    return {
      name,
      passed: reach >= -TOUCH && reach <= bound,
      detail: `${(1000 * reach).toFixed(1)} mm from its planned point at ${second.toFixed(3)} s, which lies ${(1000 * Math.abs(beyond)).toFixed(0)} mm ${beyond > 0 ? "beyond" : "within"} the bare limb's ${(1000 * length).toFixed(0)} mm from its root; bound -15 to +${(1000 * bound).toFixed(0)} mm`,
    };
  }

  /*
   * How deep the limb sinks into the other body over the strike, the deepest
   * instant named with what it sank into, so a sink after the stop reads apart
   * from one before it.
   * Parameter strike: The strike.
   * Returns: The penetration verdict.
   */
  export function penetration(strike: IStrike): IMotionCaptureCase.IVerdict {
    const g: IAutoMovieMotionHumanSegment = strike.segment;
    const gapAt: ReturnType<typeof prepareStrikingVerdictsGap> =
      prepareStrikingVerdictsGap(strike);
    let deepest: StrikingLimb.IGap & IPenetrationDeepest = {
      distance: Infinity,
      bone: undefined,
      part: "nothing",
      time: g.entryTime,
    };
    for (let t: number = g.entryTime; t <= g.end + 1e-9; t += 1 / 96) {
      const now: StrikingLimb.IGap = gapAt(t);
      if (now.distance < deepest.distance) deepest = { ...now, time: t };
    }
    return {
      name: `${strike.id} ${g.id} penetration`,
      passed: deepest.distance >= -SINK,
      detail: `deepest ${(1000 * Math.min(0, deepest.distance)).toFixed(1)} mm${deepest.distance < 0 ? ` into ${deepest.bone ?? "nothing"} (${deepest.part}) at ${deepest.time.toFixed(3)} s` : ""}; bound -10 mm`,
    };
  }

  /*
   * The largest drift of a foot's ball within the strike's plant and pivot
   * windows (a pivot turns about the ball, so the ball must stay), with that
   * window's start and the second its drift first passed 1 mm.
   * Parameter strike: The strike.
   * Returns: The support slip verdict.
   */
  export function slip(strike: IStrike): IMotionCaptureCase.IVerdict {
    const g: IAutoMovieMotionHumanSegment = strike.segment;
    let worst: number = 0;
    let where: string = "no plant or pivot window";
    const windows: readonly IAutoMovieMotionHumanPreparedContact[] =
      g.motion.contacts;
    const bonesOf: ReturnType<typeof strike.performance.bones> =
      strike.performance.bones(strike.id);
    // Each foot's ball place on its bone, prepared once.
    function prepareBall(
      part: "leftFoot" | "rightFoot",
    ): (t: number) => IAutoMovieVector3 {
      const frame: IAutoMovieMotionHumanBody["surfaces"]["sockets"]["ballLeft"] =
        strike.body.surfaces.sockets[
          part === "leftFoot" ? "ballLeft" : "ballRight"
        ];
      const place: ReturnType<
        typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
      > =
        AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          frame,
        );
      const bone: number = AutoMovieGeometryBoneIndex[frame.bone];
      return (t: number): IAutoMovieVector3 => place(bonesOf(t)[bone]!).point;
    }
    const balls: Record<"leftFoot" | "rightFoot", (
      t: number,
    ) => IAutoMovieVector3> =
      {
        leftFoot: prepareBall("leftFoot"),
        rightFoot: prepareBall("rightFoot"),
      };
    for (const c of windows) {
      if (
        (c.part !== "leftFoot" && c.part !== "rightFoot") ||
        (c.kind !== "plant" && c.kind !== "pivot")
      )
        continue;
      const start: number = Math.max(
        g.entryTime,
        g.offset + c.start * g.motion.end,
      );
      const end: number = Math.min(g.end, g.offset + c.end * g.motion.end);
      if (end <= start) continue;
      const ball: (t: number) => IAutoMovieVector3 = balls[c.part];
      const origin: IAutoMovieVector3 = ball(start);
      let onset: number | undefined;
      for (let t: number = start; t <= end + 1e-9; t += 1 / 48) {
        const d: number = AutoMovieGeometryVector3.length(
          AutoMovieGeometryVector3.subtract(ball(t), origin),
        );
        if (onset === undefined && d > 0.001) onset = t;
        if (d > worst) {
          worst = d;
          where =
            `${c.part} ${c.kind} window from ${start.toFixed(3)} s, past 1 mm at ${onset === undefined ? "none" : `${onset.toFixed(3)} s`}, worst at ${t.toFixed(3)} s`;
        }
      }
    }
    return {
      name: `${strike.id} ${g.id} support slip`,
      passed: worst <= SLIP,
      detail: `${(1000 * worst).toFixed(2)} mm (${where}); bound 5 mm`,
    };
  }

  /*
   * How far any displayed joint leaves its range of motion over the strike.
   * Parameter strike: The strike.
   * Returns: The range of motion verdict.
   */
  export function rangeOfMotion(strike: IStrike): IMotionCaptureCase.IVerdict {
    const g: IAutoMovieMotionHumanSegment = strike.segment;
    const read: (t: number) => IAutoMoviePose =
      strike.performance.pose(strike.id);
    const clamp: ReturnType<typeof AutoMovieCoreKinematics.prepareClampPose> =
      AutoMovieCoreKinematics.prepareClampPose(strike.body.skeleton);
    let over: number = 0;
    let where: string = "";
    for (let t: number = g.entryTime; t <= g.end + 1e-9; t += 1 / 48) {
      const pose: IAutoMoviePose = read(t);
      const clamped: IAutoMoviePose = clamp(pose);
      const first: (IAutoMoviePose["joints"][number] | undefined)[] = [];
      for (const joint of clamped.joints)
        first[AutoMovieGeometryBoneIndex[joint.bone]] ??= joint;
      for (const j of pose.joints) {
        const c: IAutoMoviePose["joints"][number] =
          first[AutoMovieGeometryBoneIndex[j.bone]]!;
        const d: number = Math.max(
          Math.abs((c.flexion ?? 0) - (j.flexion ?? 0)),
          Math.abs((c.abduction ?? 0) - (j.abduction ?? 0)),
          Math.abs((c.twist ?? 0) - (j.twist ?? 0)),
        );
        if (d > over) {
          over = d;
          where = ` (${j.bone} at ${t.toFixed(3)} s)`;
        }
      }
    }
    return {
      name: `${strike.id} ${g.id} range of motion`,
      passed: over <= 1e-6,
      detail: `largest overshoot ${over.toFixed(6)} deg${where}; bound 0.000001 deg`,
    };
  }

  /*
   * How far a kick's displayed ankle lies from the ankle goal its plan asks
   * for, from the launch to the stop or the peak, so a leg the fit could not
   * bring onto its goal shows.
   * Parameter strike: The kick.
   * Returns: The leg goal verdict.
   */
  export function goal(strike: IStrike): IMotionCaptureCase.IVerdict {
    const g: IAutoMovieMotionHumanSegment = strike.segment;
    const side: AutoMovieHumanSide = StrikingLimb.side(strike.limb);
    const start: number = Math.max(g.entryTime, at(g, "launch") ?? g.entryTime);
    const end: number = Math.min(g.end, strike.stop ?? peak(g));
    const bonesOf: ReturnType<typeof strike.performance.bones> =
      strike.performance.bones(strike.id);
    const ankle: number = AutoMovieGeometryBoneIndex[`${side}Foot`];
    const goal = prepareAuthoredLimbPoint(g, `${side}Leg`);
    let worst: number = 0;
    let when: number = start;
    let samples: number = 0;
    for (let t: number = start; t <= end + 1e-9; t += 1 / 48) {
      // The goal the action itself asks, read on its own motion alone.
      const asked: IAutoMovieVector3 | undefined = goal(t);
      if (asked === undefined) continue;
      samples++;
      const d: number = AutoMovieGeometryVector3.length(
        AutoMovieGeometryVector3.subtract(bonesOf(t)[ankle]!.worldPosition, asked),
      );
      if (d > worst) {
        worst = d;
        when = t;
      }
    }
    return {
      name: `${strike.id} ${g.id} leg goal`,
      passed: samples > 0 && worst <= GOAL,
      detail:
        samples === 0
          ? "the plan asks no ankle goal between the launch and the peak"
          : `the ankle lies at most ${(1000 * worst).toFixed(2)} mm from its goal (at ${when.toFixed(3)} s, ${samples} samples from ${start.toFixed(3)} to ${end.toFixed(3)} s); bound 2 mm`,
    };
  }

  /*
   * The 15 mm within which a stopped limb touches a surface or an extended one
   * its aim.
   */
  const TOUCH: number = 0.015;

  /*
   * The 10 mm a limb may sink into the other body.
   */
  const SINK: number = 0.01;

  /*
   * The 5 mm a planted or pivoting ball may drift.
   */
  const SLIP: number = 0.005;

  /*
   * The 2 mm within which a displayed ankle meets its goal.
   */
  const GOAL: number = 0.002;
}

/*
 * The record of `IPenetrationDeepest`'s site.
 */
type IPenetrationDeepest = { time: number };

/*
 * The alternatives of `ContactDeclared`'s site.
 */
type ContactDeclared = "feint" | "miss" | "graze" | undefined;

/*
 * The record of `IStrikeOther`'s site.
 */
type IStrikeOther = { id: string; body: IAutoMovieMotionHumanBody };
