import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionPropHold,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { prepareStepLocomotionTurn } from "./prepareStepLocomotionTurn";

export namespace placeStepLocomotion {
  /** One gait plan and its placement in the surrounding clock. */
  export interface IStepLocomotionStage {
    start: number;
    plan: IAutoMovieMotionHumanActionPlan;
    moving?: true;
  }

  /** Carry the displayed standing pose and support points through a gait join. */
  export function prepareStepLocomotionEntry(
    body: IAutoMovieMotionHumanBody,
  ): (
    entry: IAutoMovieMotionHumanEntryState,
    plan: IAutoMovieMotionHumanActionPlan,
    time: number,
  ) => IAutoMovieMotionHumanEntryState {
    const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
      AutoMovieMotionHumanPosture.prepareDisplay(body);
    const feetAt: ReturnType<typeof body.poseResolution.prepareBones> =
      body.poseResolution.prepareBones(["leftFoot", "rightFoot"]);
    const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    return (entry, plan, time): IAutoMovieMotionHumanEntryState => {
      const posture: IAutoMovieMotionHumanPosture = plan.posture(plan.end);
      const pose: IAutoMoviePose = display(posture);
      const feet: IAutoMovieResolvedBones = feetAt.map(pose);
      function foot(
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanEntryState.IFoot {
        const bone: IAutoMovieResolvedBone =
          feet[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
        return {
          ankle: bone.worldPosition,
          rotation: bone.worldRotation,
          planted: true,
          velocity: still,
          acceleration: still,
          spin: still,
        };
      }
      return {
        ...entry,
        time,
        base: { kind: "standing" },
        posture,
        pose,
        feet: { left: foot("left"), right: foot("right") },
        velocity: { joints: [], spins: [], linear: still, angular: still },
        acceleration: still,
        supports: plan.contacts.flatMap(
          ({
            start: _start,
            end,
            ...support
          }): IAutoMovieMotionHumanEntryState.ISupport[] =>
            end === 1 ? [support] : [],
        ),
      };
    };
  }

  /** Place the gait reads, named footfalls, and bearing windows on one clock. */
  export function place(
    entry: IAutoMovieMotionHumanEntryState,
    stages: readonly IStepLocomotionStage[],
    arrival: number,
    end: number,
  ): IAutoMovieMotionHumanPreparedPart {
    const first: IStepLocomotionStage = stages[0]!;
    if (first.moving === true) prepareStepLocomotionTurn.admitStepMovingOpening(first.start);
    const last: IStepLocomotionStage = stages.at(-1)!;
    const stageAt: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        stages.length,
        (index: number): number => stages[index]!.start,
      );
    function prepareRead(
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanActionPlan.Read {
      const reads: readonly IAutoMovieMotionHumanActionPlan.Read[] = stages.map(
        ({ plan }): IAutoMovieMotionHumanActionPlan.Read =>
          channels === undefined
            ? plan.posture
            : (plan.preparePosture?.(channels) ?? plan.posture),
      );
      const settled: IAutoMovieMotionHumanPosture = reads.at(-1)!(
        last.plan.end,
      );
      return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
        if (t >= arrival) return settled;
        const index: number = stageAt(t) - 1;
        if (index < 0) return entry.posture;
        return reads[index]!(t - stages[index]!.start, projection, evaluation);
      };
    }
    return prepareHumanPlan({
      end,
      posture: prepareRead(),
      preparePosture: prepareRead,
      hands: (["left", "right"] as const).filter((side) =>
        stages.some(({ plan }) => plan.hands?.includes(side)),
      ),
      events: placeEvents(stages, last),
      contacts: stages.flatMap((stage, index): IAutoMovieMotionHumanContactWindow[] => {
        const { start, plan }: IStepLocomotionStage = stage;
        const boundary: number = stages[index + 1]?.start ?? end;
        function share(ratio: number): number {
          return (start + plan.end * ratio) / end;
        }
        return plan.contacts.map(
          (contact): IAutoMovieMotionHumanContactWindow => ({
            ...contact,
            start:
              stage === first && contact.start === 0 ? 0 : share(contact.start),
            end: contact.end === 1 ? boundary / end : share(contact.end),
          }),
        );
      }),
      base: { kind: "standing" },
      ...(first.plan.holds === undefined
        ? {}
        : {
            holds: first.plan.holds.map(
              (hold): IAutoMovieMotionPropHold => ({
                ...hold,
                start:
                  hold.start === 0
                    ? 0
                    : (first.start + first.plan.end * hold.start) / end,
              }),
            ),
          }),
      defaults: stages.flatMap(({ plan }) => plan.defaults ?? []),
      variations: stages.flatMap(({ plan }) => plan.variations ?? []),
    });
  }

  /** Keep the foot's count across joins and name the final arrival once. */
  function placeEvents(
    stages: readonly IStepLocomotionStage[],
    last: IStepLocomotionStage,
  ): IAutoMovieMotionEvent[] {
    const count: Record<string, number> = {};
    return stages.flatMap((stage): IAutoMovieMotionEvent[] => {
      const { start, plan }: IStepLocomotionStage = stage;
      const events: IAutoMovieMotionEvent[] = [];
      for (const event of plan.events) {
        const footfall: RegExpExecArray | null =
          /^(left|right)(HeelStrike|ToeOff)\d+$/.exec(event.name);
        const time: number = start + event.time;
        if (footfall !== null) {
          const stem: string = footfall[1]! + footfall[2]!;
          const next: number = (count[stem] ?? 0) + 1;
          count[stem] = next;
          events.push({ ...event, name: `${stem}${next}`, time });
        } else if (stage === last) events.push({ ...event, time });
      }
      return events;
    });
  }
}
