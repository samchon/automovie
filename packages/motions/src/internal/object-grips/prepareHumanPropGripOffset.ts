import type { HumanGripOffset } from "./HumanGripOffset";
import type { IHumanGripContact } from "./IHumanGripContact";
import type { IHumanPreparedGripContact } from "./IHumanPreparedGripContact";
import { prepareHumanGripContactGeometry } from "./prepareHumanGripContactGeometry";

/** Prepare fixed grip-socket geometry or read it from each displayed hand. */
export function prepareHumanPropGripOffset<Live extends unknown[]>(
  offset: HumanGripOffset<Live>,
): IHumanPreparedGripContact<Live> {
  if (typeof offset === "function")
    return {
      read: (hand, ...live): IHumanGripContact =>
        prepareHumanGripContactGeometry(offset(hand, ...live)),
    };
  const fixed: IHumanGripContact = prepareHumanGripContactGeometry(offset);
  return { fixed, read: (): IHumanGripContact => fixed };
}
