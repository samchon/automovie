import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanPosture } from "../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrackResult } from "../prepared-tracks/prepareHumanLimbTrackResult";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import { prepareHumanPostureLinkFrame } from "../reference-frames/prepareHumanPostureLinkFrame";
import { prepareLiveHumanFrame } from "../reference-frames/prepareLiveHumanFrame";
import { readHeldFrameTarget } from "../reference-frames/readHeldFrameTarget";

/** Hold the wrist in screen coordinates during each dwell and carry it to each hover. */
export function prepareHeldTextWrist(
  context: IAutoMovieMotionHumanActionContext,
  { holding, typing, prop, phases, screen, wrists }: IHeldTextWrist,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const beneath: ReturnType<typeof prepareHumanBeneathObservation> = prepareHumanBeneathObservation(
    context,
  );
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(
      context.body,
      context.entry.pose,
    );
  const attached: ReturnType<typeof readHeldFrameTarget> = readHeldFrameTarget(
    context,
    prop,
    holding,
  );
  if (!attached.success) return attached;
  const carrier: typeof attached.value = attached.value;
  const anchor: ReturnType<typeof prepareLiveHumanFrame> = prepareLiveHumanFrame(
    context,
    carrier.of,
  );
  const rest: ReturnType<typeof prepareLiveHumanFrame> = prepareLiveHumanFrame(
    context,
    { type: "link", link: `${typing}Hand` },
  );
  const elbow: ReturnType<typeof prepareHumanPostureLinkFrame> = prepareHumanPostureLinkFrame(
    context.body,
    `${typing}LowerArm`,
  );
  const inHand: ReturnType<typeof AutoMovieCoreRigidTransform.prepareCompose> =
    AutoMovieCoreRigidTransform.prepareCompose(
      AutoMovieCoreRigidTransform.prepareCompose(carrier.transform)(screen),
    );
  const keys: IHumanLimbKey[] = [];
  const warnings: IAutoMovieMotionError[] = [...(attached.warnings ?? [])];
  for (const [time, wrist] of [
    [0, undefined],
    ...wrists,
    [phases.end, undefined],
  ] as const) {
    const observed: ReturnType<typeof beneath> = beneath(time);
    if (!observed.success) return withContactWarnings(observed, { warnings });
    warnings.push(...(observed.warnings ?? []));
    const posture: IAutoMovieMotionHumanPosture = observed.value;
    const before: () => IAutoMovieMotionHumanPosture = (): IAutoMovieMotionHumanPosture => posture;
    const anchored: ReturnType<typeof anchor.at> = anchor.at(before, time);
    if (!anchored.success) return withContactWarnings(anchored, { warnings });
    warnings.push(...(anchored.warnings ?? []));
    const frame: IAutoMovieRigidTransform = anchored.value;
    let goal: IAutoMovieRigidTransform;
    if (wrist !== undefined) goal = inHand(wrist);
    else {
      const resting: ReturnType<typeof rest.at> = rest.at(before, time);
      if (!resting.success) return withContactWarnings(resting, { warnings });
      warnings.push(...(resting.warnings ?? []));
      goal = AutoMovieCoreRigidTransform.prepareRelative(frame)(resting.value);
    }
    const pose: IAutoMoviePose = display(posture);
    keys.push({
      type: "stop",
      time,
      frame,
      pose,
      goal: {
        point: goal.position,
        rotation: goal.rotation,
        bend: AutoMovieCoreRigidTransform.prepareLocalPoint(frame)(
          elbow(posture).position,
        ),
      },
      ...(wrist !== undefined ? { fixedWrist: true, placed: [holding] } as const : {}),
    });
  }
  const fitted: ReturnType<typeof prepareHumanLimbTrackResult> = prepareHumanLimbTrackResult(
    {
      body: context.body,
      limb: `${typing}Arm`,
      start: 0,
      end: phases.end,
      keys,
      command: "AutoMovieMotionHumanFingerActs.text",
      ...(context.work === undefined ? {} : { work: context.work }),
    },
  );
  return withContactWarnings(
    fitted.success
      ? {
          ...fitted,
          value: prepareHumanPart({
            tracks: [{ ...fitted.value, on: `${holding}Hand` }],
          }),
        }
      : fitted,
    { warnings },
  );
}

interface IHeldTextWrist {
  holding: AutoMovieHumanSide;
  typing: AutoMovieHumanSide;
  prop: string;
  phases: IAutoMovieMotionHumanPhases<string>;
  screen: IAutoMovieRigidTransform;
  wrists: readonly [time: number, wrist: IAutoMovieRigidTransform][];
}
