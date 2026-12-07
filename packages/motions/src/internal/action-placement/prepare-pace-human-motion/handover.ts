import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
} from "@automovie/interface";

import { handover as stationarySeatAdmissionHandover } from "../../locomotion/stationary-seat-admission/handover";
import type { IHandover as IPreparePaceHumanMotionHandover } from "./IHandover";
import type { IResults as IPreparePaceHumanMotionResults } from "./IResults";

/** One preparation borrows the previous solutions and owns its writes. */
export function handover(
  previous: IPreparePaceHumanMotionResults | undefined,
  refuse?: IAutoMovieMotionHumanActionContext.IHandover["refuse"],
): IPreparePaceHumanMotionHandover {
  let ordinal: number = 0;
  const warm: readonly IAutoMovieMotionHumanArmPlanned.IWarm[] =
    previous?.arms ?? [];
  return {
    ...stationarySeatAdmissionHandover(previous?.seats),
    warm,
    last: [...warm],
    next: (): number => ordinal++,
    ...(refuse === undefined ? {} : { refuse }),
  };
}
