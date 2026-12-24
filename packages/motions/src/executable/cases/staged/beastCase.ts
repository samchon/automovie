import type { IAutoMovieStagingBody, IAutoMovieStagingStatement } from "@automovie/interface";

import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import type { placeBeast } from "./placeBeast";

/**
 * Animals alone, or with things, do something. Nobody who plays the case is in it.
 *
 * How long it takes may follow from the size of the animals, so the acts say it. Where they state
 * no seconds, the case ends with the last moment that they name.
 */
export function beastCase<Name extends string>(name: string, { beasts, things = () => [], boxes = [], does }: beastCase.IScene<Name>): IStagedCase {
  return {
    name,
    stage: () => {
      const animals: Readonly<Record<Name, placeBeast.IBeast>> = beasts();
      const placed: readonly IPlacedModel[] = [...Object.values<placeBeast.IBeast>(animals).map(({ animal }) => animal), ...things()];
      return { bodies: [GROUND, ...boxes, ...placed.map(({ body }) => body)], declarations: placed.map(({ declaration }) => declaration), ...does(animals) };
    },
  };
}
export namespace beastCase {
  export interface IScene<Name extends string> {
    /** The animals by the names that the acts call them. */
    readonly beasts: () => Readonly<Record<Name, placeBeast.IBeast>>;

    /** Declared models beside them. */
    readonly things?: () => readonly IPlacedModel[];

    /** Bars, blocks and other even boxes. */
    readonly boxes?: readonly IAutoMovieStagingBody[];

    /** Its seconds, the acts and the promises. */
    readonly does: (animals: Readonly<Record<Name, placeBeast.IBeast>>) => { readonly seconds?: number; readonly statements: readonly IAutoMovieStagingStatement[] };
  }
}
