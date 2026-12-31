import type { IAutoMovieModelYieldSheet, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declareSkinDeclare } from "../../internal/templates/declareSkinDeclare";

/** The contact offered by a surface between its supports. */
export namespace AutoMovieArchetypeSkin {
  type Fabric = IAutoMovieModelYieldSheet["fabric"];
  type Web = NonNullable<IAutoMoviePartAssembly["webs"]>[string];
  type Cover = NonNullable<IAutoMoviePartAssembly["covers"]>[string];

  export type Input<Drawn extends Web | Cover = Web> =
    | { readonly outcome: "drawn"; readonly web: Drawn }
    | ({
        readonly leaf: Omit<IAutoMoviePartLeaf, "type" | "yields">;
        readonly along: IAutoMovieModelYieldSheet["along"];
        readonly source: string;
      } & (
        | { readonly outcome: "hanging"; readonly fabric: Pick<Fabric, "bending" | "damping"> }
        | { readonly outcome: "stretched"; readonly fabric: Fabric & Required<Pick<Fabric, "warp" | "weft">> }
      ));
  export type Surface<Drawn extends Web | Cover = Web> =
    | { readonly contact: "none"; readonly web: Drawn }
    | { readonly contact: "sheet"; readonly leaf: IAutoMoviePartLeaf };

  /** A web has no solid. A hanging or stretching sheet is held at its fixed ports. */
  export function declare<Drawn extends Web | Cover = Web>(input: Input<Drawn>): Surface<Drawn> {
    return declareSkinDeclare(input);
  }
}
