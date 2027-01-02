import type { IAutoMovieResolvedContact } from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import type { IMovingContact } from "../mass-movement/IMovingContact";
import { preparePhaseContacts } from "../mass-movement/preparePhaseContacts";

/** Read the intersecting faces in relation order, including partial answers. */
export function readBearingAt(
  passes: IPasses,
  props: Parameters<IPasses["readContacts"]>[0] & { readonly second: number; readonly slips: false },
): (accepts: (relation: number) => boolean) => readonly IAutoMovieResolvedContact[] {
  const prepare = passes.readContacts.prepareContactStage;
  if (prepare && !passes.debit && !passes.reserve) {
    const reader = preparePhaseContacts({
      weigh: passes.weighRig,
      ...props,
      staging: prepare(props.staging),
    }, undefined, true);
    const placed = reader.readInstant(props.second, props.side).value;
    return (accepts) => placed.filter(({ relation }) => accepts(relation));
  }
  const answer = passes.readContacts(props);
  return (accepts) => answer.value
    .filter(({ at, patches }: IMovingContact) => !patches?.separatedAtAnchor && accepts(at.relation))
    .map(({ at }) => at);
}
