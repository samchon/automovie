import type { IAutoMovieInstantReference, IAutoMovieStagingBody, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assure } from "../../../internal/test/staging/assure";
import type { IStagedCase } from "./IStagedCase";
import { tableAt } from "./tableAt";

/**
 * The same case under another name that goes on for some seconds, such as a kneel in which somebody
 * then does something. What the first case keeps to its end is kept to the new end. The first case
 * states its seconds.
 */
export function goesOn(name: string, shown: IStagedCase, { seconds, things = () => [], tables = [], boxes = [], does }: goesOn.IMore): IStagedCase {
  return {
    name,
    stage: (person) => {
      const { bodies, declarations = [], statements, seconds: before, ...stage } = shown.stage(person);
      assure(before !== undefined, `${shown.name} states no seconds after which something may follow`);
      const others: readonly IPlacedModel[] = [...tables.map(tableAt.placed), ...things(person)];
      return {
        ...stage, seconds: before + seconds, bodies: [...bodies, ...boxes, ...others.map(({ body }) => body)],
        declarations: [...declarations, ...others.map(({ declaration }) => declaration)], statements: [...statements, ...does(at(STAGE_START.id, before))],
      };
    },
  };
}
export namespace goesOn {
  /** What comes then. */
  export interface IMore {
    /** Seconds that it takes. */
    readonly seconds: number;

    /** Declared models, tables and even boxes that are there from the first second. */
    readonly things?: (person: IStagedCase.PersonName) => readonly IPlacedModel[];
    readonly tables?: readonly tableAt.ITable[];
    readonly boxes?: readonly IAutoMovieStagingBody[];

    /** The acts and the promises, from the moment at which the first case ended. */
    readonly does: (from: IAutoMovieInstantReference) => readonly IAutoMovieStagingStatement[];
  }
}
