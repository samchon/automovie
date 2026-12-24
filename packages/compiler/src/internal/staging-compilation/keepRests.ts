import type { IMovement } from "./IMovement";
import type { IOpenedLeg } from "./IOpenedLeg";
import type { ITimed } from "./ITimed";
import { addressKey } from "./addressKey";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { holdRest } from "./holdRest";

/**
 * Let every contact that stood before a leg rest where it has rested.
 *
 * One that sets in later is chosen anew when one of its bodies begins in the leg, because that body
 * may come there another way.
 */
export function keepRests(timed: ITimed, { bodies, finished }: Pick<IOpenedLeg, "bodies" | "finished">): ITimed {
  const rests: IMovement["rests"] = finished?.rests;
  if (rests === undefined || rests.size === 0) return timed;
  const { staging, schedule } = timed;
  const second: number = schedule.seconds[timed.begin]!;
  return {
    ...timed,
    staging: {
      ...staging,
      statements: staging.statements.map((one) => {
        const values: Float64Array | undefined = rests.get(addressKey(one.address));
        if (values === undefined) return one;
        const stands: boolean = schedule.seconds[one.from]! < second || !one.frames.slice(0, 2).flatMap(bodiesOfFrame).some((body) => bodies.has(body));
        return stands ? holdRest(one, values) : one;
      }),
    },
  };
}
