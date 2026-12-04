import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareStandPosture } from "../../internal/locomotion/prepareStandPosture";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareAssembleHumanPosture,
} from "../../internal/body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { ropeSwingTrajectory } from "../../rope/internal/ropeSwingTrajectory";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import { prepareHumanBeneath } from "../../internal/reference-frames/prepareHumanBeneath";

export namespace prepareHumanFlightSwing {
  /**
   * Time the forward half swing and ballistic release from AutoMovie
   * eb9a001caed3a263b994c92a27c0cd49d8ac988f,
   * packages/motions/src/rope/internal/ropeSwing.ts.
   */
  export function prepare(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IPendulum,
    start: number,
  ): IHumanSwingFlight {
    const { body }: IAutoMovieMotionHumanActionContext = context;
    const entry: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(
      start,
    );
    const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
      prepareAssembleHumanPosture(body);
    const readHips: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      ["hips"],
    );
    const hips: IAutoMovieVector3 = hipsOf(entry);
    const anchor: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(
      context, { target: props.anchor },
    )(start).position;
    const landing: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
      context, { target: props.landing },
    )(start);
    const reach: number = Math.hypot(anchor.x - hips.x, anchor.z - hips.z);
    if (anchor.y <= hips.y || reach <= AutoMovieEngineFilmTolerance.REFINEMENT)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "anchor",
        value: anchor,
        reason: "the virtual pendulum starts below and to one side of its anchor",
        fix: "place the launch off the vertical through the anchor",
      });
    const direction: IAutoMovieVector3 = {
      x: (anchor.x - hips.x) / reach,
      y: 0,
      z: (anchor.z - hips.z) / reach,
    };
    const trajectory: ropeSwingTrajectory.ITrajectory = ropeSwingTrajectory(
      anchor,
      direction,
      hips,
    );
    const yaw: number = AutoMovieEngineMath.degrees(
      Math.atan2(direction.x, direction.z),
    );
    const standing: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
      landing.position,
      yaw,
    );
    const standingHips: IAutoMovieVector3 = hipsOf(standing);
    const stood: number = standingHips.y;
    const g: number = AutoMovieEngineGravity.STANDARD;
    const step: number = trajectory.half / 96;
    const speedBound: number = (Math.PI / 2) * Math.sqrt(
      g * AutoMovieEngineVector3.distance(anchor, hips),
    );
    const resolution: number = Math.min(
      step / 32,
      AutoMovieEngineFilmTolerance.REFINEMENT / (32 * speedBound),
    );
    let best: IRelease | undefined;
    const samples: IRelease[] = Array.from(
      { length: 97 },
      (_: unknown, i: number): IRelease => releaseAt(i * step),
    );
    for (let i: number = 1; i < samples.length - 1; ++i) {
      const sample: IRelease = samples[i]!;
      if (sample.miss < (best?.miss ?? Infinity)) best = sample;
      if (
        sample.miss > samples[i - 1]!.miss ||
        sample.miss > samples[i + 1]!.miss ||
        sample.miss === Infinity
      ) continue;
      const minimum: ReturnType<typeof AutoMovieEngineMath.bracketedMinimum> =
        AutoMovieEngineMath.bracketedMinimum(
          (time: number): number => releaseAt(time).miss,
          samples[i - 1]!.time,
          samples[i + 1]!.time,
          resolution,
        );
      const refined: IRelease = releaseAt(minimum.at);
      if (refined.miss < (best?.miss ?? Infinity)) best = refined;
    }
    if (best === undefined || best.miss > AutoMovieEngineFilmTolerance.SITE)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "landing",
        value: landing.position,
        reason: "no measured release lands within the site tolerance",
        fix: "place the landing on the forward swing's path",
      });
    const touchdown: number = best.time + best.duration;
    // The source's landing absorption interval.
    return {
      timing: { release: best.time, touchdown, duration: touchdown + 0.35 },
      trajectory,
      releasePosition: best.position,
      releaseVelocity: best.velocity,
      entry,
      hips,
      anchor,
      direction,
      landing,
      standing,
      standingHips,
    };

    function hipsOf(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
      const bones: IAutoMovieResolvedBones = readHips(assemble(posture).pose);
      return bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
    }

    function releaseAt(time: number): IRelease {
      const p: IAutoMovieVector3 = trajectory.at(time);
      const v: IAutoMovieVector3 = trajectory.velocity(time);
      const height: number = p.y - stood;
      const discriminant: number = v.y ** 2 + 2 * g * height;
      const speed: number = Math.sqrt(Math.max(0, discriminant));
      const duration: number = height > 0 && v.y < 0
        ? (2 * height) / (speed - v.y)
        : (v.y + speed) / g;
      return {
        time,
        duration,
        position: p,
        velocity: v,
        miss: discriminant < 0 || duration <= 0
          ? Infinity
          : Math.hypot(
              p.x + v.x * duration - standingHips.x,
              p.z + v.z * duration - standingHips.z,
            ),
      };
    }
  }

  /** Bound swing geometry, measured from the launch second. */
  export interface IHumanSwingFlight {
    timing: IAutoMovieMotionHumanFlight.ISwung;
    trajectory: ropeSwingTrajectory.ITrajectory;
    releasePosition: IAutoMovieVector3;
    releaseVelocity: IAutoMovieVector3;
    entry: IAutoMovieMotionHumanPosture;
    hips: IAutoMovieVector3;
    anchor: IAutoMovieVector3;
    direction: IAutoMovieVector3;
    landing: IAutoMovieRigidTransform;
    standing: IAutoMovieMotionHumanPosture;
    standingHips: IAutoMovieVector3;
  }

  interface IRelease {
    time: number;
    duration: number;
    miss: number;
    position: IAutoMovieVector3;
    velocity: IAutoMovieVector3;
  }
}
