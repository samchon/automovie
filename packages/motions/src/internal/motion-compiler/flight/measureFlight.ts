import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieResult,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanLowestSole } from "../../foot-support/prepareHumanLowestSole";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanOperationTiming } from "../timing/IHumanOperationTiming";
import type { IFlightRelease } from "./IFlightRelease";
import { planFlight } from "./planFlight";
import { prepareFlightLaunch } from "./prepareFlightLaunch";

/**
 * Time a flight from its release: the seconds until its landing part meets
 * the landing, with the `apex` it publishes.
 *
 * Give the release a push computes (`measureFlightTakeoffRelease`) when the
 * flight follows one; without it the flight leaves from the entered posture at
 * its entered velocity, launched by `launch`. A flight that only joins the
 * postures beneath it has the length its instants give, and is not measured.
 *
 * @param path The operation's axis in the authoring tree, for refusals.
 */
export function measureFlight(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IAirborne<string>,
  release: IFlightRelease | undefined,
  path: string,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const from: IAutoMovieResult<IFlightRelease, IAutoMovieMotionError, null> =
    release !== undefined ? { success: true, value: release } : entered();
  if (!from.success) return from;
  const plan: ReturnType<typeof planFlight> = planFlight(context, props, from.value, path);
  if (!plan.success) return plan;
  const seconds: number = plan.value.seconds;
  const shaped: boolean = props.shape !== undefined;
  const events: IAutoMovieMotionEvent[] = [
    ...(shaped ? [{ name: "closed", time: seconds / 5 }] : []),
    ...(plan.value.apex === undefined ? [] : [{ name: "apex", time: plan.value.apex }]),
    ...(shaped ? [{ name: "opened", time: seconds - seconds / 5 }] : []),
    ...(props.land === undefined ? [] : [{ name: "land", time: seconds }]),
  ].sort((a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number => a.time - b.time);
  return {
    ...plan,
    value: {
      seconds,
      events,
      uses: [],
    },
  };

  function entered(): IAutoMovieResult<IFlightRelease, IAutoMovieMotionError, null> {
    if (props.launch === undefined)
      return refuseHumanMotion({
        kind: "parameter",
        axis: `${path}.launch`,
        value: undefined,
        reason: "a flight that joins the postures beneath it lasts as long as its instants say",
        fix: "give the flight a launch to time it, or time its phase another way",
      }, context.offset);
    const launched: ReturnType<typeof prepareFlightLaunch> = prepareFlightLaunch(
      context,
      props.launch,
      0,
      context.entry.velocity.linear,
      0,
      `${path}.launch`,
    );
    if (!launched.success) return launched;
    return {
      ...launched,
      value: {
        position: context.entry.posture.root,
        velocity: launched.value,
        lowest: prepareHumanLowestSole(context.body)(
          preparePoseBones(context.body)(context.entry.pose),
        ),
      },
    };
  }
}
