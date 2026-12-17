import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanLegChain,
  IAutoMovieMotionHumanWalkLegClearance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { readHumanBone } from "../../body-kinematics/readHumanBone";
import { humanFootHeading } from "../../foot-support/humanFootHeading";
import {
  preparePlaceHumanLeg,
} from "../../limb-chain-placement/preparePlaceHumanLeg";
import {
  prepareFitHumanLegSwivel,
} from "../../limb-swivel/prepareFitHumanLegSwivel";
import type {
  IWalkLegCapsulesPrepared,
} from "../../locomotion/IWalkLegCapsulesPrepared";
import { WALK_REACH_EXTENSION } from "../../locomotion/WALK_REACH_EXTENSION";
import {
  prepareWalkLegCapsules,
} from "../../locomotion/prepareWalkLegCapsules";
import {
  prepareWalkLegClearanceExcess,
} from "../../locomotion/prepareWalkLegClearanceExcess";
import {
  prepareWalkLegTrailing,
} from "../../locomotion/prepareWalkLegTrailing";
import { walkReachPrepareSwing } from "../../locomotion/walkReachPrepareSwing";
import {
  readStrikingEntryFeet,
} from "../../striking-target/readStrikingEntryFeet";
import type { IWalkFootEnd } from "../../walk-foot-contacts/IWalkFootEnd";
import type { IWalkReachGround } from "../../walking-terrain/IWalkReachGround";
import {
  prepareWalkReachGround,
} from "../../walking-terrain/prepareWalkReachGround";
import {
  prepareWalkReachPelvis,
} from "../../walking-terrain/prepareWalkReachPelvis";
import type { IStaggerDorsalFoot } from "./IStaggerDorsalFoot";
import type { IStaggerDorsalPlant } from "./IStaggerDorsalPlant";
import type { StaggerBendAxis } from "./StaggerBendAxis";
import type {
  IStaggerAdmissionWalk,
} from "./prepare-stagger-admission/IStaggerAdmissionWalk";
import { prepareApart } from "./prepare-stagger-admission/prepareApart";
import { prepareStaggerDorsal } from "./prepareStaggerDorsal";
import { readStaggerStandingFeet } from "./readStaggerStandingFeet";
import {
  STAGGER_SETTLING_DISTANCE,
} from "./stagger-bounds/STAGGER_SETTLING_DISTANCE";
import { prepareStaggerKneePole } from "./stagger-knots/prepareStaggerKneePole";
import type {
  IStaggerRecoveryFoot,
} from "./stagger-recover/IStaggerRecoveryFoot";
import type {
  IStaggerRecoveryStep,
} from "./stagger-recover/IStaggerRecoveryStep";
import {
  prepareStaggerRecoveryFoot,
} from "./stagger-recover/prepareStaggerRecoveryFoot";
import { staggerLean } from "./staggerLean";

/**
 * Prepare whether a stagger's legs hold its recovery at the given instants
 * (`staggerRecover`): at each, the pelvis carried by the centre of mass's
 * trajectory less the trunk's shift of it (`staggerLean`; the hips read upright,
 * the trunk's tilt about them left out of the legs' reading) and lowered to the
 * height its planted legs allow (`walkReachGround`, the walk's own closed-form
 * claim of each leg's reach with its knee `walkReach`'s least bend), and every
 * planted leg then solved as the two-bone chain it is: its hip-to-ankle
 * distance within the thigh and shank, its knee's flexion inside the rig's knee
 * range (by the cosine law on the measured thigh and shank), and its thigh no
 * further behind the hip than the hip's extension allows (`walkLeg.trailing`
 * against `walkReach.EXTENSION`); a foot touching down must also end its swing
 * inside the swing's own leg ranges (`walkReach.swing`, to
 * `staggerBounds.SETTLED`). Where the feet cross, the two planted legs, each
 * posed by the posture's own leg fit, must keep within the tangle audit's give
 * of each other (`walkLegClearance.excess`, `walkLegClearance.BOUND`).
 *
 * The admission decides every instant it reads: each test is a closed-form
 * reading of the legs under one pelvis, so no instant is left undecided and no
 * stance trajectory is solved.
 *
 * @param body The body.
 * @param entry The posture the push meets.
 * @param bend The centre of mass's shift per sine of the trunk's pitch and
 *   roll (`staggerKnots.bending`).
 * @param crossing Whether the feet cross at the instants to read, so the two
 *   planted legs' clearance is read.
 * @returns The stage that takes the recovery's steps, the centre of mass's
 *   trajectory from the entry's, the extrapolated centre of mass and the
 *   entry's centre, at seconds since the action's start, and returns the
 *   reader of whether every planted leg holds at the seconds to read, since
 *   the action's start.
 */
export function prepareStaggerAdmission(
  body: IAutoMovieMotionHumanActionContext["body"],
  entry: IAutoMovieMotionHumanActionContext["entry"],
  bend: Record<StaggerBendAxis, IAutoMovieVector3>,
  crossing: boolean,
): (walk: IStaggerAdmissionWalk) => (instants: readonly number[]) => boolean {
  const entered: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanFoot.IPlacement
  > = readStrikingEntryFeet(entry);
  const thigh: number = body.measure.thigh;
  const shank: number = body.measure.shank;
  const fullReach: number = thigh + shank + 1e-9;
  const squaredReach: number = thigh ** 2 + shank ** 2;
  const scale: number = 2 * thigh * shank;
  const flexion: Record<AutoMovieHumanSide, number> = {
    left: kneeFlexion("left"),
    right: kneeFlexion("right"),
  };
  function kneeFlexion(side: AutoMovieHumanSide): number {
    return (
      AutoMovieCoreKinematics.getConstraint(
        `${side}LowerLeg`,
        readHumanBone(body, `${side}LowerLeg`)?.constraint ?? null,
      )?.flexion?.max ?? 180
    );
  }
  const dorsal: ReturnType<typeof prepareStaggerDorsal> =
    prepareStaggerDorsal(body);
  const initial: Readonly<Record<AutoMovieHumanSide, IStaggerDorsalPlant>> = {
    left: dorsal.place.left(entered.left),
    right: dorsal.place.right(entered.right),
  };
  const groundOf: ReturnType<typeof prepareWalkReachGround> =
    prepareWalkReachGround(body);
  const pelvisOf: ReturnType<typeof prepareWalkReachPelvis> =
    prepareWalkReachPelvis(body);
  const trailingOf: ReturnType<typeof prepareWalkLegTrailing> =
    prepareWalkLegTrailing(body);
  const swing: Record<AutoMovieHumanSide, ReturnType<typeof walkReachPrepareSwing>> = {
    left: walkReachPrepareSwing(body, "left"),
    right: walkReachPrepareSwing(body, "right"),
  };

  // Crossed legs clear in closed form: each leg a two-bone chain whose knee
  // lies on its circle about the hip-to-ankle axis toward its knee hint
  // (`staggerKnots.kneePole`), and each thigh and shank the bounding capsule
  // of every probe of its segment (`walkLegCapsules.prepare`). Capsules
  // that keep apart hold every probe apart, so the legs clear; only legs
  // whose capsules meet are posed by the posture's own fit and read as the
  // tangle audit reads them. The premise is the fit's knee lying in the
  // plane of its hint, which the fit's own hint asks of it.
  // Only a crossed double support needs the leg collision geometry.
  const clearance: IWalkLegCapsulesPrepared | undefined = crossing
    ? prepareWalkLegCapsules(body)
    : undefined;
  const poles: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareStaggerKneePole>
  > = {
    left: prepareStaggerKneePole(body, "left"),
    right: prepareStaggerKneePole(body, "right"),
  };
  const apart: ReturnType<typeof prepareApart> | undefined =
    clearance === undefined
      ? undefined
      : prepareApart(poles, thigh, shank, clearance.capsules);
  const excess: ReturnType<typeof prepareWalkLegClearanceExcess> | undefined =
    clearance === undefined
      ? undefined
      : prepareWalkLegClearanceExcess(clearance);
  const fit = clearance === undefined
    ? undefined
    : {
        left: prepareFitHumanLegSwivel(body, "left"),
        right: prepareFitHumanLegSwivel(body, "right"),
      };
  const place = clearance === undefined
    ? undefined
    : {
        left: preparePlaceHumanLeg(body, "left"),
        right: preparePlaceHumanLeg(body, "right"),
      };
  return (walk: IStaggerAdmissionWalk) => {
    const lean: ReturnType<typeof staggerLean> = staggerLean(
      body,
      entry,
      walk,
      bend,
    );
    const schedule: Record<AutoMovieHumanSide, IStaggerRecoveryFoot> = {
      left: prepareStaggerRecoveryFoot(walk.steps, "left"),
      right: prepareStaggerRecoveryFoot(walk.steps, "right"),
    };
    const landings: readonly IStaggerDorsalPlant[] = walk.steps.map(
      (step: IStaggerRecoveryStep): IStaggerDorsalPlant =>
        dorsal.place[step.side](step.to),
    );
    return (instants: readonly number[]): boolean => {
      for (const t of instants) {
        // The feet as the steps schedule them, a swinging foot read where it
        // left with its share, as the displayed feet are (`StaggerFeet`).
        const feet: Record<AutoMovieHumanSide, IStaggerDorsalFoot> = readStaggerStandingFeet(
          schedule,
          initial,
          landings,
          t,
        );
        for (const side of ["left", "right"] as const) {
          const place: number | undefined = schedule[side].swinging(t);
          if (place !== undefined) {
            const step: IStaggerRecoveryStep = walk.steps[place]!;
            const ratio: number = (t - step.start) / (step.land - step.start);
            feet[side] = {
              placement: step.from,
              toes: 0,
              swing: {
                u: ratio,
                off: step.start,
                on: step.land,
              },
              ratio,
              step,
            };
          }
        }

        // The pelvis on the centre of mass's trajectory less the trunk's shift of
        // it (`staggerLean`), lowered as the legs ask.
        const root: IAutoMovieVector3 = lean(t).root;
        const ground: IWalkReachGround = groundOf(
          root,
          pelvisOf(
            root,
            entry.posture.yaw,
            entry.posture.joints.hips ?? [0, 0, 0],
            feet,
          ),
          feet,
          {},
          undefined,
          undefined,
          dorsal.read(walk.pressure(t), feet),
        );
        const planted: AutoMovieHumanSide[] = (
          ["left", "right"] as const
        ).filter(
          (side: AutoMovieHumanSide): boolean => feet[side].swing === undefined,
        );
        const trailing: ReturnType<typeof trailingOf> = trailingOf(ground.yaw);
        const settled: Partial<Record<AutoMovieHumanSide, IWalkFootEnd>> = {};
        for (const side of planted) {
          const hip: IAutoMovieVector3 = ground.hips[side];
          const foot: IWalkFootEnd = ground.stances[side]().end;
          settled[side] = foot;
          const ankle: IAutoMovieVector3 = foot.ankle;
          const reach: number = AutoMovieCoreVector3.distance(hip, ankle);
          if (reach > fullReach) return false;

          // The knee's flexion by the cosine law: 180 degrees less the angle
          // between the thigh and the shank at the knee.
          const inner: number = Math.acos(
            Math.min(1, Math.max(-1, (squaredReach - reach ** 2) / scale)),
          );
          if (180 - (inner * 180) / Math.PI > flexion[side]) return false;
          if (
            trailing(hip, ankle) > WALK_REACH_EXTENSION
          )
            return false;

          // Match prepareStaggerFeet at the incoming endpoint. Swing-only
          // limits fade out as the stance takes over at a share of one.
          if (schedule[side].touching(t) !== undefined) {
            const swung: IWalkFootEnd = swing[side](
              ground,
              {
                placement: { ankle: foot.ankle, rotation: foot.rotation },
                toes: foot.toes,
              },
              1,
            );
            if (
              AutoMovieCoreVector3.distance(swung.ankle, foot.ankle) >
              STAGGER_SETTLING_DISTANCE
            )
              return false;
          }
        }

        // Crossed feet: the two planted legs as the posture's fit poses them,
        // their knees toward the hints the posture gives them.
        if (
          apart !== undefined &&
          excess !== undefined &&
          fit !== undefined &&
          place !== undefined &&
          planted.length === 2
        ) {
          if (
            apart(ground, settled as Record<AutoMovieHumanSide, IWalkFootEnd>)
          )
            continue;
          const pelvis: IAutoMovieQuaternion =
            ground.pelvis ??
            humanPostureHeading({ yaw: ground.yaw, pitch: 0, roll: 0 });
          const legs: IAutoMovieMotionHumanWalkLegClearance.ILeg[] = [];
          for (const side of planted) {
            const foot: IWalkFootEnd = settled[side]!;
            const pole: IAutoMovieVector3 = poles[side](
              ground.root,
              ground.yaw,
              humanFootHeading(foot.rotation),
            );
            const swivel: IAutoMovieMotionHumanLegChain.ISwivel =
              fit[side](
                pelvis,
                ground.hips[side],
                foot.ankle,
                pole,
                foot.rotation,
              );
            const posed: IAutoMovieMotionHumanLegChain.IPosed | null =
              place[side](pelvis, ground.hips[side], foot.ankle, swivel);
            if (posed === null) return false;
            legs.push({ ...posed, side, rotation: foot.rotation });
          }
          if (
            excess(legs[0]!, legs[1]!) >
            AutoMovieCoreFilmTolerance.SELF
          )
            return false;
        }
      }
      return true;
    };
  };
}
