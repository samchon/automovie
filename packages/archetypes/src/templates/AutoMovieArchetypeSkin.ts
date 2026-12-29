import type { IAutoMovieModelYieldSheet, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declareSkinDeclare } from "../internal/templates/declareSkinDeclare";

/** The contact offered by a surface between its supports. */
export namespace AutoMovieArchetypeSkin {
  type Fabric = IAutoMovieModelYieldSheet["fabric"];
  export type Input =
    | { readonly outcome: "drawn"; readonly web: NonNullable<IAutoMoviePartAssembly["webs"]>[string] }
    | ({
        readonly leaf: Omit<IAutoMoviePartLeaf, "type" | "yields">;
        readonly along: IAutoMovieModelYieldSheet["along"];
        readonly source: string;
      } & (
        | { readonly outcome: "hanging"; readonly fabric: Pick<Fabric, "bending" | "damping"> }
        | { readonly outcome: "stretched"; readonly fabric: Fabric & Required<Pick<Fabric, "warp" | "weft">> }
      ));
  export type Surface =
    | { readonly contact: "none"; readonly web: NonNullable<IAutoMoviePartAssembly["webs"]>[string] }
    | { readonly contact: "sheet"; readonly leaf: IAutoMoviePartLeaf };

  /** A web has no solid. A hanging or stretching sheet is held at its fixed ports. */
  export function declare(input: Input): Surface {
    return declareSkinDeclare(input);
  }
}
