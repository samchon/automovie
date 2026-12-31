import type { AutoMovieCompilerSide } from "@automovie/interface";

import { prepareWeights } from "../tree-sweep/prepareWeights";
import type { IContactMotion } from "./IContactMotion";
import type { IMovingContact } from "./IMovingContact";
import type { ISurfaceShapes } from "./ISurfaceShapes";
import { prepareSurfaceShapes } from "./prepareSurfaceShapes";
import { prepareContactInputs } from "./prepareContactInputs";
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
  let surfaces: ISurfaceShapes | undefined;
  const inputs = new Map<IContactMotion.ITransport["pieces"], {
    readonly staging: IContactMotion.ITransport["staging"];
    readonly schedule: IContactMotion.ITransport["schedule"];
    readonly shared: ReturnType<typeof prepareContactInputs>;
  }>();
  function reader(law: IContactMotion.ITransport, interval: IContactMotion["interval"]): IContactMotion.Read {
    if (law.prepared) return law.prepared;
    const { staging, schedule, pieces } = law;
    let known = inputs.get(pieces);
    if (!known || known.staging !== staging || known.schedule !== schedule) {
      known = { staging, schedule, shared: prepareContactInputs(law) };
      inputs.set(pieces, known);
    }
    const { lookup, firstOf, carriersAt } = known.shared;
    return prepareContactTransport(law, interval, { ...law, weigh, lookup, firstOf, carriersAt });
  }
  function bind(motion: IContactMotion | null): IContactMotion | null {
    if (!motion?.transport) return motion;
    const prior = bound.get(motion);
    if (prior) return prior;
    const read = reader(motion.transport, motion.interval);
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
      const copy: NonNullable<IMovingContact["patches"]> = { ...patches, motions: [bearing, borne] };
      Object.defineProperty(copy, "surfaces", { value: surfaces ??= prepareSurfaceShapes(), enumerable: false });
      return { ...contact, moves, patches: copy };
    }
    return moves === contact.moves ? contact : { ...contact, moves };
  };
}
