import type { IAutoMovieModelDeclaration, IAutoMoviePartSurface } from "@automovie/interface";

import { declareContact } from "../internal/primitives/declareContact";

/** Contacts in the local frame of a part, with +Y out and +X along a held edge. */
export namespace AutoMovieArchetypeContact {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;
  export type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

  /** Lengths in metres. A seat starts at its front edge and reaches toward -Z. */
  export interface IInput {
    readonly frame: Site["frame"];
    readonly shape:
      | { readonly type: "grip"; readonly length: Measure; readonly radius: Measure }
      | { readonly type: "edge"; readonly length: Measure }
      | { readonly type: "ledge"; readonly length: Measure; readonly thickness: Measure }
      | { readonly type: "round"; readonly radius: Measure; readonly thickness?: Measure }
      | { readonly type: "pad" | "seat"; readonly width: Measure; readonly depth: Measure };
  }

  /** State the surface and its free turn about a grip or a round face. */
  export function of(input: IInput): Site {
    return declareContact(input);
  }
}
