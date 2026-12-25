import type { IAutoMovieStagingBody, IAutoMovieStagingLayer, IAutoMovieStagingStatement } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { standsStill } from "./standsStill";
import { tableAt } from "./tableAt";
import { ORIGIN } from "../../../internal/statement/ORIGIN";

/**
 * One or more persons do something with each other and with things.
 *
 * Whoever does not move stands on the places that both feet have at the begin.
 */
export function companyCase(name: string, { seconds, persons = [{ id: "a" }], things, tables = [], boxes = [], misses, does, invariant }: companyCase.ICompany): IStagedCase {
  const isInvariant: boolean = invariant ?? (things === undefined && persons.every(({ person }) => person !== undefined));
  return {
    name,
    ...(isInvariant ? { invariant: true } : {}),
    stage: (unnamed) => {
      const placed: readonly IPlacedModel[] = [
        ...persons.map(({ id, person = unnamed, at = ORIGIN, facing = 0, values = [], layers = [] }): IPlacedModel => {
          const { body, ...model } = placePerson({ id, person, at, facing, values });
          return { ...model, body: { ...body, layers } };
        }),
        ...tables.map(tableAt.placed), ...(things === undefined ? [] : things(unnamed)),
      ];
      return {
        ...(seconds === undefined ? {} : { seconds }), bodies: [GROUND, ...boxes, ...placed.map(({ body }) => body)], declarations: placed.map(({ declaration }) => declaration),
        ...(misses === undefined ? {} : { misses }),
        statements: [...persons.filter(({ moves = false }) => !moves).map(({ id }) => standsStill(id, here())), ...does()],
      };
    },
  };
}
export namespace companyCase {
  /** Who and what there is, and what happens. */
  export interface ICompany extends Pick<IStagedCase.IStage, "seconds" | "misses"> {
    /** The persons. One, `a`, at the origin when absent. */
    readonly persons?: readonly IPerson[];

    /** Declared models. The argument is whoever the case does not name. */
    readonly things?: (person: IStagedCase.PersonName) => readonly IPlacedModel[];

    /** Tables, counters and benches to work at. */
    readonly tables?: readonly tableAt.ITable[];

    /** Blocks and other even boxes. */
    readonly boxes?: readonly IAutoMovieStagingBody[];

    /** The acts and the promises. */
    readonly does: () => readonly IAutoMovieStagingStatement[];

    /**
     * Explicitly declare whether `stage(person)` is independent of its `person` argument. Absent,
     * inferred true only when every entry in `persons` fixes `person` and `things` is omitted.
     */
    readonly invariant?: boolean;
  }

  /** One person. */
  export interface IPerson extends Pick<Parameters<typeof placePerson>[0], "id" | "facing" | "values"> {
    /** Name of one of the known people. Whoever plays the case chooses one when absent. */
    readonly person?: IStagedCase.PersonName;

    /** The ground below the hips. The origin when absent. */
    readonly at?: Parameters<typeof placePerson>[0]["at"];

    /** What lies on the skin and on the hair, such as foam. Nothing when absent. */
    readonly layers?: readonly IAutoMovieStagingLayer[];

    /** Whether the acts say what bears the person. */
    readonly moves?: boolean;
  }
}
