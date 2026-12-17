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
import { sameInputsList } from "./sameInputsList";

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
  | ((
    body: IAutoMovieMotionHumanBody,
    inputs: IStationarySeatAdmissionInputs,
  ) => IStationarySeatAdmissionStage | undefined)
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
  return (
    body: IAutoMovieMotionHumanBody,
    inputs: IStationarySeatAdmissionInputs,
  ): IStationarySeatAdmissionStage | undefined => {
    const previous: IStationarySeatAdmissionAdmission | undefined = exchange.previous?.[ordinal];
    // Settlement borrows the preceding solve and starts last with the same
    // entries. Accept only that solve's own output, never another warm seed.
    const empty: boolean = handover.warm.length === 0 &&
      handover.last.length === 0;
    const retained: boolean =
      previous !== undefined &&
      sameInputsList(previous.writes, handover.warm, Object.is) &&
      sameInputsList(previous.writes, handover.last, Object.is);
    if (!empty && !retained) return undefined;
    // A prepared body's rig data are fixed for its lifetime.
    const earlier: IStationarySeatAdmissionPath | undefined =
      retained && previous !== undefined && previous.body === body && sameInputs(previous.inputs, inputs)
        ? previous.path
        : undefined;
    return {
      earlier,
      remember(path: IStationarySeatAdmissionPath): void {
        // A failed optional attempt can also publish a seed. Do not
        // suppress its effects or a new solve from a different warm start.
        if (
          (!empty && earlier?.arms !== path.arms) ||
          (handover.last.length !== 0 && (
            path.hanging || handover.last.length !== 1 ||
            handover.last[0]!.group !== `${path.ordinal}:left+right`
          ))
        )
          return;
        exchange.last[ordinal] = { body, inputs, path, writes: [...handover.last] };
      },
    };
  };
}
