import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { prepareHumanPostureLinkFrame } from "../reference-frames/prepareHumanPostureLinkFrame";
import { readHeldFrameTarget } from "../reference-frames/readHeldFrameTarget";

/** Keep the wrist in a fixed material frame during the taps, as in Drake's FixedOffsetFrame. */
export function prepareHeldTextWrist(
  context: IAutoMovieMotionHumanActionContext,
  { holding, typing, prop, phases, screen, wrist, heldTimes }: IHeldTextWrist,
): IAutoMovieMotionHumanPreparedPart {
  const beneath: ReturnType<typeof prepareHumanBeneath> = prepareHumanBeneath(context);
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(context.body, context.entry.pose);
  const carrier = readHeldFrameTarget(context, prop, holding);
  const anchor = prepareHumanFrame(context, carrier.of)(beneath).at;
  const rest = prepareHumanFrame(context, { type: "link", link: `${typing}Hand` })(beneath).at;
  const elbow: ReturnType<typeof prepareHumanPostureLinkFrame> = prepareHumanPostureLinkFrame(context.body, `${typing}LowerArm`);
  const inScreen: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(screen)(wrist);
  const held: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(carrier.transform)(inScreen);
  const keys: readonly IHumanLimbKey[] = [0, ...heldTimes, phases.end].map(
    (time: number): IHumanLimbKey => {
      const frame: IAutoMovieRigidTransform = anchor(time);
      const active: boolean = time !== 0 && time !== phases.end;
      const goal: IAutoMovieRigidTransform = active
        ? held
        : AutoMovieEngineRigidTransform.prepareRelative(frame)(rest(time));
      const posture: ReturnType<typeof beneath> = beneath(time);
      const pose: IAutoMoviePose = display(posture);
      return {
        type: "stop", time, frame, pose,
        goal: {
          point: goal.position,
          rotation: goal.rotation,
          bend: AutoMovieEngineRigidTransform.prepareLocalPoint(frame)(elbow(posture).position),
        },
        ...(active ? { fixedWrist: true, placed: [holding] } as const : {}),
      };
    },
  );
  const fitted: IAutoMovieMotionHumanPreparedLimb = prepareHumanLimbTrack({
    body: context.body,
    limb: `${typing}Arm`,
    start: 0,
    end: phases.end,
    keys,
    command: "AutoMovieMotionHumanFingerActs.text",
    ...(context.work === undefined ? {} : { work: context.work }),
  });
  return prepareHumanPart({ tracks: [{ ...fitted, on: `${holding}Hand` }] });
}

interface IHeldTextWrist {
  holding: AutoMovieHumanSide;
  typing: AutoMovieHumanSide;
  prop: string;
  phases: IAutoMovieMotionHumanPhases<string>;
  screen: IAutoMovieRigidTransform;
  wrist: IAutoMovieRigidTransform;
  heldTimes: readonly number[];
}
