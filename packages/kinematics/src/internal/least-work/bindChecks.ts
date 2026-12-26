import type { IPasses } from "../leg-solving/IPasses";
import { isSameStage } from "../staged-motion/isSameStage";
import type { IPreparedCheck } from "./IPreparedCheck";
import { prepareCheck } from "./prepareCheck";

/**
 * Let one movement of a staging after another be tested against what all of them are asked.
 *
 * The service stays the one that is handed over, so whoever counts it still does. Only the staging and
 * the seconds that were asked last are kept, because whoever changes them goes on with the changed ones.
 */
export function bindChecks(
  { checkBase }: Pick<IPasses, "checkBase">,
): Pick<IPasses, "checkBase"> {
  let known: IPreparedCheck | null = null;
  return {
    checkBase: (unit, props) => {
      if (props.prepared !== undefined) return checkBase(unit, props);
      if (
        known === null ||
        known.schedule !== props.schedule ||
        known.reads !== props.reads ||
        !isSameStage(known.staging, props.staging)
      )
        known = prepareCheck(props);
      return checkBase(unit, { ...props, prepared: known });
    },
  };
}
