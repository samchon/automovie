import type { AutoMovieCompilerSide } from "@automovie/interface";

import { prepareWeights } from "../tree-sweep/prepareWeights";
import type { IContactMotion } from "./IContactMotion";
import type { IMovingContact } from "./IMovingContact";
import { prepareContactTransport } from "./prepareContactTransport";

/**
 * Share each original frame reader across one calculation, including after a data-only copy.
 * A missing frame and two disjoint patches both give no contact. Report the former at its source.
 */
export function prepareContactMotions(
  unavailable: (motion: IContactMotion, second: number, side: AutoMovieCompilerSide) => void,
): (contact: IMovingContact) => IMovingContact {
  const bound = new Map<IContactMotion, IContactMotion>();
  const weigh = prepareWeights();
  function bind(motion: IContactMotion | null): IContactMotion | null {
    if (!motion?.transport) return motion;
    const prior = bound.get(motion);
    if (prior) return prior;
    const read = prepareContactTransport(motion.transport, motion.interval, { ...motion.transport, weigh });
    const prepared: IContactMotion.Read = (second, side) => {
      const sample = read(second, side);
      if (!sample) unavailable(motion, second, side);
      return sample;
    };
    const transport = { ...motion.transport };
    Object.defineProperty(transport, "prepared", { value: prepared, enumerable: false });
    const copy = { ...motion, transport };
    bound.set(motion, copy);
    return copy;
  }
  return (contact) => {
    const moves = bind(contact.moves);
    const { patches } = contact;
    if (patches) {
      const [base, own] = patches.motions;
      const bearing = bind(base);
      const borne = bind(own);
      if (base !== bearing || own !== borne)
        return { ...contact, moves, patches: { ...patches, motions: [bearing, borne] } };
    }
    return moves === contact.moves ? contact : { ...contact, moves };
  };
}
