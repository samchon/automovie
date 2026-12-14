import type {
  IAutoMovieMotionHumanArmPlanned,
} from "@automovie/interface";

import { HUMAN_ARM_PREPARATION_ABORT } from "../../arm-pose-planning/HUMAN_ARM_PREPARATION_ABORT";
import { handover as stationarySeatAdmissionHandover } from "../../locomotion/stationary-seat-admission/handover";
import type { IHandover as IPreparePaceHumanMotionHandover } from "./IHandover";
import type { IResults as IPreparePaceHumanMotionResults } from "./IResults";

/** One preparation borrows the previous solutions and owns its writes. */
export function handover(
  previous: IPreparePaceHumanMotionResults | undefined,
  refuse?: IPreparePaceHumanMotionHandover[typeof HUMAN_ARM_PREPARATION_ABORT],
  placing?: boolean,
): IPreparePaceHumanMotionHandover {
  let ordinal: number = 0;
  const warm: readonly IAutoMovieMotionHumanArmPlanned.IWarm[] =
    previous?.arms ?? [];
  return {
    ...stationarySeatAdmissionHandover(previous?.seats),
    fixed: refuse === undefined && previous?.fixed !== undefined
      ? previous.fixed
      : { walk: {}, support: {}, mount: {} },
    mount: previous?.mount,
    warm,
    last: [...warm],
    next: (): number => ordinal++,
    ...(placing === true ? { placing: true } : {}),
    ...(refuse === undefined ? {} : { [HUMAN_ARM_PREPARATION_ABORT]: refuse }),
  };
}
