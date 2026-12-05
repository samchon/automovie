import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IInputs as IStationarySeatAdmissionInputs } from "./IInputs";
import type { IStage as IStationarySeatAdmissionStage } from "./IStage";
import { SEATING } from "./SEATING";
import type { IHandover as IStationarySeatAdmissionHandover } from "./IHandover";
import type { IExchange as IStationarySeatAdmissionExchange } from "./IExchange";
import type { Data } from "./Data";
import { UNSUPPORTED } from "./UNSUPPORTED";
import { capture } from "./capture";
import type { IAdmission as IStationarySeatAdmissionAdmission } from "./IAdmission";
import type { IPath as IStationarySeatAdmissionPath } from "./IPath";
import { same } from "./same";

/**
 * A command gets one slot, including when it cannot share a preparation.
 */
export function take(
  handover: IAutoMovieMotionHumanActionContext.IHandover | undefined,
):
  | ((body: IAutoMovieMotionHumanBody, inputs: IStationarySeatAdmissionInputs) => IStationarySeatAdmissionStage | undefined)
  | undefined {
  if (handover === undefined || !(SEATING in handover)) return undefined;
  const own: IStationarySeatAdmissionHandover = handover as IStationarySeatAdmissionHandover &
    IAutoMovieMotionHumanActionContext.IHandover;
  const exchange: IStationarySeatAdmissionExchange = (own[SEATING] ??= {
    previous: undefined,
    last: [],
    ordinal: 0,
  });
  const ordinal: number = exchange.ordinal++;
  return (body: IAutoMovieMotionHumanBody, inputs: IStationarySeatAdmissionInputs): IStationarySeatAdmissionStage | undefined => {
    // The group's planned routes have no warm dependency or writes to replay.
    if (handover.warm.length !== 0 || handover.last.length !== 0)
      return undefined;
    const data: Data | typeof UNSUPPORTED = capture(inputs, new Set());
    if (data === UNSUPPORTED) return undefined;
    const previous: IStationarySeatAdmissionAdmission | undefined = exchange.previous?.[ordinal];
    // A prepared body's rig data are fixed for its lifetime.
    const earlier: IStationarySeatAdmissionPath | undefined =
      previous?.body === body && same(previous.data, data)
        ? previous.path
        : undefined;
    return {
      earlier,
      remember(path: IStationarySeatAdmissionPath): void {
        if (handover.last.length === 0)
          exchange.last[ordinal] = { body, data, path };
      },
    };
  };
}
