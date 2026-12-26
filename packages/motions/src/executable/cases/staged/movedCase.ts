import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { thingMoves } from "./thingMoves";

/** Declared machines and things go stated ways with their parts. Nobody who plays the case is in it. */
export function movedCase(name: string, rows: readonly movedCase.IRow[], beside: () => readonly IPlacedModel[] = () => []): IStagedCase {
  return {
    name,
    invariant: true,
    stage: () => {
      const made = rows.map(({ make, ...move }) => ({ thing: make(), ...move }));
      const placed: readonly IPlacedModel[] = [...made.map(({ thing }) => thing), ...beside()];
      return {
        // What turns without a stop still turns when the picture ends, so nothing comes behind it.
        seconds: Math.max(...rows.map(({ lasts, marks, turns, ramp }) => (lasts ?? marks.at(-1)!.at) + (turns === undefined || ramp !== undefined ? 0.2 : 0))),
        bodies: [GROUND, ...placed.map(({ body }) => body)], declarations: placed.map(({ declaration }) => declaration), statements: made.flatMap(thingMoves),
      };
    },
  };
}
export namespace movedCase {
  /** One thing and its way. */
  export interface IRow extends Omit<thingMoves.IMove, "thing"> {
    readonly make: () => IPlacedModel;
  }
}
