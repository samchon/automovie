import type { IAutoMovieStagingStatement } from "@automovie/interface";

import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import type { IStagedCase } from "./IStagedCase";

/** The same case under another name, with further bodies and what happens to them. */
export function withThings(name: string, shown: IStagedCase, beside: () => readonly IPlacedModel[], also: () => readonly IAutoMovieStagingStatement[]): IStagedCase {
  return {
    name,
    stage: () => {
      const { bodies, declarations = [], statements, ...stage } = shown.stage();
      const others: readonly IPlacedModel[] = beside();
      return {
        ...stage, bodies: [...bodies, ...others.map(({ body }) => body)], declarations: [...declarations, ...others.map(({ declaration }) => declaration)], statements: [...statements, ...also()],
      };
    },
  };
}
