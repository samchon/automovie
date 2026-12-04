import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../../internal/action-channels/motionHumanChannel";
import type { IHumanLimbKey } from "../../internal/prepared-tracks/IHumanLimbKey";
import { placeHumanKeys } from "../../internal/prepared-tracks/placeHumanKeys";
import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanJointTrack } from "../../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "../../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHumanRootTrack } from "../../internal/prepared-tracks/prepareHumanRootTrack";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { prepareReadPreparedVector } from "../../internal/prepared-track-sampling/prepareReadPreparedVector";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import {
  prepareAdmitHumanLimbReach,
} from "../../internal/limb-chain-placement/prepareAdmitHumanLimbReach";
import { AutoMovieMotionHumanEntry } from "../AutoMovieMotionHumanEntry";

export namespace prepareStepFootwork {
  /** Admit a standing entry whose feet have stationary ground supports. */
  export function admitStepGround(context: IAutoMovieMotionHumanActionContext): void {
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    AutoMovieMotionHumanEntry.planted(context);
    for (const side of SIDES) {
      const support = AutoMovieMotionHumanEntry.support(context, `${side}Foot`);
      if (support?.support.kind === "ground") continue;
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: support?.support.kind ?? null,
        reason: `the ${side} foot needs a fixed ground plant at entry`,
        fix: "enter standing with both feet on the ground",
      });
    }
  }

  /**
   * Encode the authored floor posture in root and leg tracks. Admit the stop
   * poses before refining the root and swing. Check the displayed feet once
   * the evaluator's closed-form leg reads have been prepared.
   */
  export function prepare(
    context: IAutoMovieMotionHumanActionContext,
    props: IStepFootwork,
  ): IAutoMovieMotionHumanPreparedPart {
    const { end, required, side, read, axis, value, events, swings }: IStepFootwork =
      props;
    const stops: readonly number[] = required.filter(
      (time: number, index: number): boolean => index === 0 || time !== required[index - 1],
    );
    const root: ReadVector = (posture): IAutoMovieVector3 => posture.root;
    const ankle: ReadVector = (posture): IAutoMovieVector3 => goal(
      posture,
      side,
    ).point;
    const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
      AutoMovieMotionHumanPosture.prepareDisplay(
        context.body,
        context.entry.pose,
      );
    const landmarks: readonly IStepKey[] = stops.map((time): IStepKey => {
      const posture: IAutoMovieMotionHumanPosture = read(time);
      return {
        type: "stop",
        time,
        posture,
        pose: display({ ...posture, limbs: {} }),
      };
    });
    for (const leg of SIDES) {
      const admit: ReturnType<typeof prepareAdmitHumanLimbReach> =
        prepareAdmitHumanLimbReach(context.body, `${leg}Leg`);
      for (const { pose, posture } of landmarks) {
        try {
          admit(pose!, goal(posture, leg));
        } catch (error: unknown) {
          rethrowReach(error);
        }
      }
    }
    const times: readonly number[] = placeHumanKeys({
      times: stops,
      error: (times: readonly number[]) => {
        const keys: readonly IStepKey[] = readKeys(times);
        const rootAt: ReadTrack = prepareVector(keys, root);
        const ankleAt: ReadTrack = prepareVector(keys, ankle);
        return (t: number): number => {
          const posture: IAutoMovieMotionHumanPosture = read(t);
          return (
            Math.max(
              AutoMovieEngineVector3.distance(rootAt(t), root(posture)),
              AutoMovieEngineVector3.distance(ankleAt(t), ankle(posture)),
            ) / AutoMovieEngineFilmTolerance.REFINEMENT
          );
        };
      },
    });
    const keys: readonly IStepKey[] = readKeys(times);
    const poses: readonly IAutoMoviePose[] = keys.map(
      ({ pose, posture }: IStepKey): IAutoMoviePose =>
        pose ?? display({ ...posture, limbs: {} }),
    );
    const heading: IAutoMovieQuaternion = humanPostureHeading(
      context.entry.posture,
    );
    const command: string = axis === "by"
      ? "AutoMovieMotionHumanStep.cross"
      : "AutoMovieMotionHumanStep.lunge";
    const tracks: IAutoMovieMotionHumanPreparedTrack[] = [
      prepareHumanRootTrack({
        start: 0,
        end,
        position: vectorKeys(keys, root),
        rotation: [{ type: "stop", time: 0, value: heading }],
      }),
    ];
    // Playback starts from the tracks. Give the channels the step does not
    // drive their displayed entry pose, under any tracks the caller adds.
    for (const joint of context.entry.pose.joints) {
      const channel = motionHumanChannel(joint.bone);
      if (channel === "leftLeg" || channel === "rightLeg") continue;
      tracks.push({
        ...prepareHumanJointTrack({
          start: 0,
          end,
          bone: joint.bone,
          blend: "replace",
          angles: [
            {
              type: "stop",
              time: 0,
              value: {
                x: joint.flexion ?? 0,
                y: joint.abduction ?? 0,
                z: joint.twist ?? 0,
              },
            },
          ],
        }),
        entered: true,
      });
    }
    for (const leg of SIDES) {
      try {
        tracks.push(
          prepareHumanLimbTrack({
            start: 0,
            end,
            body: context.body,
            limb: `${leg}Leg`,
            command,
            ...(context.work === undefined ? {} : { work: context.work }),
            keys: keys.map(
              ({ type, time, posture }, index): IHumanLimbKey => ({
                type,
                time,
                goal: goal(posture, leg),
                pose: poses[index]!,
              }),
            ),
          }),
        );
      } catch (error: unknown) {
        rethrowReach(error);
      }
    }

    const support: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const contacts: IAutoMovieMotionHumanPreparedContact[] = [
      plant(support, 0, end),
    ];
    let settled: number = 0;
    for (const { start, end: land } of swings) {
      if (settled < start) contacts.push(plant(side, settled, start));
      settled = land;
    }
    // A terminal landing also describes which foot supports the next action.
    contacts.push(plant(side, settled, end));
    const part: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
      tracks,
      events,
      contacts,
      ends: { kind: "standing" },
    });
    const sample: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(context.body, {
        ...part,
        end,
        interrupts: {},
      });
    const feet = context.body.poseResolution.prepareBones([
      "leftFoot",
      "rightFoot",
    ]);
    for (const { time, posture } of keys) {
      // The exact end of a track is excluded by the evaluator.
      const t: number = time === end ? end - end * Number.EPSILON : time;
      const shown: IAutoMovieResolvedBones = feet.map(
        display(sample(t, [], undefined, context.entry.posture)),
      );
      for (const leg of SIDES) {
        const actual: IAutoMovieVector3 = shown[AutoMovieEngineBoneIndex[`${leg}Foot`]]!.worldPosition;
        const miss: number = AutoMovieEngineVector3.distance(
          actual,
          goal(posture, leg).point,
        );
        if (miss > AutoMovieEngineFilmTolerance.SITE)
          refuseReach(`the displayed ${leg} ankle misses its target by ${(1000 * miss).toFixed(1)} mm at ${time.toFixed(3)} s`);
      }
    }
    return part;

    function rethrowReach(error: unknown): never {
      if (!(error instanceof AutoMovieMotionHumanRefusal) || error.kind !== "reach")
        throw error;
      return refuseReach(error.reason);
    }

    function refuseReach(reason: string): never {
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis,
        value,
        reason,
        fix: "shorten the step or start from a stance closer to the landing",
      });
    }

    function readKeys(times: readonly number[]): IStepKey[] {
      return times.map((time: number): IStepKey =>
        landmarks.find((key): boolean => key.time === time) ??
        { type: "pass", time, posture: read(time) },
      );
    }

    function plant(
      side: AutoMovieHumanSide,
      start: number,
      until: number,
    ): IAutoMovieMotionHumanPreparedContact {
      return {
        part: `${side}Foot`,
        kind: "plant",
        start: start / end,
        end: until / end,
        support: { kind: "ground" },
      };
    }
  }

  function goal(
    posture: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
  ): IHumanLimbKey["goal"] {
    const value: IAutoMovieHumanLimbGoal = posture.limbs[`${side}Leg`]!;
    return { ...value, rotation: value.rotation!, reach: "exact" };
  }

  function vectorKeys(
    keys: readonly IStepKey[],
    value: ReadVector,
  ): AutoMovieEngineMotionKeyCurve.IVectorKey[] {
    return keys.map(
      ({ type, time, posture }): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
        type,
        time,
        value: value(posture),
      }),
    );
  }

  function prepareVector(keys: readonly IStepKey[], value: ReadVector): ReadTrack {
    return prepareReadPreparedVector(
      prepareHumanCurve({
        type: "vector",
        keys: vectorKeys(keys, value),
      }),
    );
  }

  interface IStepFootwork {
    end: number;
    required: readonly number[];
    side: AutoMovieHumanSide;
    read: (t: number) => IAutoMovieMotionHumanPosture;
    axis: "by" | "travel";
    value: number;
    events: readonly IAutoMovieMotionEvent[];
    swings: readonly ISwing[];
  }

  interface ISwing {
    start: number;
    end: number;
  }

  interface IStepKey {
    type: "stop" | "pass";
    time: number;
    posture: IAutoMovieMotionHumanPosture;
    pose?: IAutoMoviePose;
  }

  type ReadVector = (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3;
  type ReadTrack = (t: number) => IAutoMovieVector3;
  const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
}
