import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { IAdmission as IStationarySeatAdmissionAdmission } from "./IAdmission";
import type { IExchange as IStationarySeatAdmissionExchange } from "./IExchange";
import type { IHandover as IStationarySeatAdmissionHandover } from "./IHandover";
import type { IInputs as IStationarySeatAdmissionInputs } from "./IInputs";
import type { IPath as IStationarySeatAdmissionPath } from "./IPath";
import type { IStage as IStationarySeatAdmissionStage } from "./IStage";
import { sameInputs } from "./sameInputs";

/**
 * A command gets one slot, including when it cannot share a preparation.
 *
 * `preparePaceHumanMotionHandover` builds every handover the motions
 * preparation passes, with its `seating` field declared, so the public
 * handover is read as that shape. A handover from elsewhere reads no
 * earlier admissions, so nothing replays, and this occurrence's are
 * recorded on it.
 */
export function take(
  handover: IAutoMovieMotionHumanActionContext.IHandover | undefined,
):
  | ((body: IAutoMovieMotionHumanBody, inputs: IStationarySeatAdmissionInputs) => IStationarySeatAdmissionStage | undefined)
  | undefined {
  if (handover === undefined) return undefined;
  const own: IStationarySeatAdmissionHandover = handover as IStationarySeatAdmissionHandover &
    IAutoMovieMotionHumanActionContext.IHandover;
  const exchange: IStationarySeatAdmissionExchange = (own.seating ??= {
    previous: undefined,
    last: [],
    ordinal: 0,
  });
  const ordinal: number = exchange.ordinal++;
  return (body: IAutoMovieMotionHumanBody, inputs: IStationarySeatAdmissionInputs): IStationarySeatAdmissionStage | undefined => {
    // The group's planned routes have no warm dependency or writes to replay.
    if (handover.warm.length !== 0 || handover.last.length !== 0)
      return undefined;
    const previous: IStationarySeatAdmissionAdmission | undefined = exchange.previous?.[ordinal];
    // A prepared body's rig data are fixed for its lifetime.
    const earlier: IStationarySeatAdmissionPath | undefined =
      previous?.body === body && sameInputs(previous.inputs, inputs)
        ? previous.path
        : undefined;
    return {
      earlier,
      remember(path: IStationarySeatAdmissionPath): void {
        if (handover.last.length === 0)
          exchange.last[ordinal] = { body, inputs, path };
      },
    };
  };
}
