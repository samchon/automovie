import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { thingMoves } from "./thingMoves";

/** Declared machines and things go stated ways with their parts. Nobody who plays the case is in it. */
export function movedCase(name: string, rows: readonly movedCase.IRow[], beside: () => readonly IPlacedModel[] = () => []): IStagedCase {
  return {
    name,
    stage: () => {
      const made = rows.map(({ make, ...move }) => ({ thing: make(), ...move }));
      const placed: readonly IPlacedModel[] = [...made.map(({ thing }) => thing), ...beside()];
      return {
        // What turns or travels without a stop still moves when the picture ends, so nothing comes behind it.
        seconds: Math.max(...rows.map(({ lasts, marks, turns, ramp }) => {
          const continuous = (ramp === undefined && Object.values(turns ?? {}).some((turn) => typeof turn === "number")) ||
            marks.at(-1)?.velocity !== undefined;
          return (lasts ?? marks.at(-1)!.at) + (continuous ? 0 : 0.2);
        })),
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
