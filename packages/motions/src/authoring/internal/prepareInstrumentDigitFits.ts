import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieFitDigitToTarget,
  IAutoMovieHumanDigitGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanDefaults } from "../AutoMovieMotionHumanDefaults";
import { certifyHumanHandSequence } from "../../internal/pose-clearance/certifyHumanHandSequence";

export namespace prepareInstrumentDigitFits {
  export interface IInstrumentDigit {
    digit: AutoMovieHumanDigit;
    surface: IAutoMovieMotionHumanHand.DigitSurface;
  }

  /** Read the actual fitted tip or pad against its requested contact point. */
  export function prepare(
    context: IAutoMovieMotionHumanActionContext,
    side: AutoMovieHumanSide,
    digits: readonly IInstrumentDigit[],
  ): IInstrumentDigitFits {
    const point = AutoMovieMotionHumanDefaults.number(context, {
      key: "contact.point",
    });
    const touch = AutoMovieMotionHumanDefaults.number(context, {
      key: "contact.touch",
    });
    const sensors = digits.map(({ digit, surface }: IInstrumentDigit) => {
      const prepared = HumanHand.prepareFrameRead(
        context.body,
        side,
        surface,
        "relaxed",
      );
      return {
        digit,
        surface,
        kind: surface.endsWith("Tip") ? "tip" : "pad",
        ...prepared,
      };
    });
    const chains: AutoMovieHumanoidBone[][] = digits.map(
      ({ digit }: IInstrumentDigit): AutoMovieHumanoidBone[] =>
        AutoMovieEngineKinematics.humanoidDigitBones(digit),
    );
    const unique = chains.filter(
      (chain: AutoMovieHumanoidBone[], index: number): boolean =>
        chains.findIndex((earlier: AutoMovieHumanoidBone[]): boolean => earlier[0] === chain[0]) === index,
    );
    const bones = preparePoseBones(context.body, [...new Set(
      sensors.flatMap((sensor): readonly AutoMovieHumanoidBone[] => sensor.requiredBones()),
    )]);
    function misses(pose: IAutoMoviePose, goals: Goals): readonly IDigitMiss[] {
      const placed: IAutoMovieResolvedBones = bones(pose);
      return sensors.flatMap(({ digit, kind, read }): IDigitMiss[] => {
        const goal: IAutoMovieHumanDigitGoal | undefined = goals[digit];
        if (goal === undefined || goal.surface !== kind) return [];
        const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          goal.point,
          read(placed).point,
        );
        const distance: number = AutoMovieEngineVector3.length(delta);
        return distance > point.value ? [{ digit, delta, distance }] : [];
      });
    }
    return {
      defaults: [point.use, ...(unique.length > 1 ? [touch.use] : [])],
      offsets(pose: IAutoMoviePose): ReadonlyMap<IAutoMovieMotionHumanHand.DigitSurface, IAutoMovieVector3> {
        const placed: IAutoMovieResolvedBones = bones(pose);
        const hand = AutoMovieEngineRigidTransform.bone(placed[AutoMovieEngineBoneIndex[`${side}Hand`]]!);
        const local = AutoMovieEngineRigidTransform.prepareLocalPoint(hand);
        return new Map(sensors.map(({ surface, read }): [IAutoMovieMotionHumanHand.DigitSurface, IAutoMovieVector3] =>
          [surface, local(read(placed).point)],
        ));
      },
      misses,
      preparePointFit(): ReturnType<IInstrumentDigitFits["preparePointFit"]> {
        const { body } = context;
        const suffix: string = side === "left" ? "Left" : "Right";
        const fitters = sensors.map(({ digit, surface, kind }, index: number) => ({
          digit,
          kind,
          fit: AutoMovieEngineKinematics.prepareFitDigitToTarget({
            skeleton: body.skeleton,
            topology: body.topology,
            rig: body.poseResolution,
            bones: chains[index]!,
            effector: body.surfaces.regions[`${surface}${suffix}` as AutoMovieHumanoidRegion],
            jointAxes: AutoMovieEngineHumanoidJointAxes,
            restFrames: AutoMovieEngineHumanoidRestFrame,
          }),
        }));
        // Keep the anatomical surface and projected joint ranges. At a playing
        // point the digit can roll or uncouple if facing and curl would miss it.
        return (pose: IAutoMoviePose, goals: Goals, missed: readonly IDigitMiss[]): IAutoMoviePose => {
          const edits = new Map<AutoMovieHumanoidBone, IAutoMovieJointPose>();
          for (const { digit } of missed) {
            const goal: IAutoMovieHumanDigitGoal = goals[digit]!;
            const { fit } = fitters.find((item) => item.digit === digit && item.kind === goal.surface)!;
            context.work?.({
              kind: "fit", operation: "fitDigitToTarget", command: "AutoMovieMotionHumanHand.voice",
            });
            const fitted: IAutoMovieFitDigitToTarget.IResult = fit(pose, goal.point);
            for (const joint of fitted.joints) edits.set(joint.bone, joint);
          }
          return { ...pose, joints: pose.joints.map((joint) => edits.get(joint.bone) ?? joint) };
        };
      },
      verify(
        pose: IAutoMoviePose,
        at: number,
        goals: Goals,
        axis: (digit: AutoMovieHumanDigit) => string,
      ): void {
        const [miss] = misses(pose, goals);
        if (miss === undefined) return;
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: axis(miss.digit),
          value: miss.distance,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: point.value,
            unit: "m",
          },
          reason: `${miss.digit} misses the playing surface by ${miss.distance} m at ${at} s`,
          fix: "move the wrist or trade the note to a reachable digit",
        });
      },
      certify(
        tracks: readonly IAutoMovieMotionHumanPreparedJoint[],
        poses: readonly IAutoMoviePose[],
        start: number,
        end: number,
      ): void {
        if (unique.length > 1)
          certifyHumanHandSequence(context, unique, tracks, poses, start, end, touch.value);
      },
    };
  }

  type Goals = Readonly<Partial<Record<AutoMovieHumanDigit, IAutoMovieHumanDigitGoal>>>;

  interface IDigitMiss {
    digit: AutoMovieHumanDigit;
    delta: IAutoMovieVector3;
    distance: number;
  }

  interface IInstrumentDigitFits {
    defaults: readonly IAutoMovieMotionHumanDefault.IUse[];
    offsets(pose: IAutoMoviePose): ReadonlyMap<IAutoMovieMotionHumanHand.DigitSurface, IAutoMovieVector3>;
    misses(pose: IAutoMoviePose, goals: Goals): readonly IDigitMiss[];
    preparePointFit(): (pose: IAutoMoviePose, goals: Goals, misses: readonly IDigitMiss[]) => IAutoMoviePose;
    verify(
      pose: IAutoMoviePose,
      at: number,
      goals: Goals,
      axis: (digit: AutoMovieHumanDigit) => string,
    ): void;
    certify(
      tracks: readonly IAutoMovieMotionHumanPreparedJoint[],
      poses: readonly IAutoMoviePose[],
      start: number,
      end: number,
    ): void;
  }
}
