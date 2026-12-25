import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";
import type { ITurnstileAssembly } from "./ITurnstileAssembly";

/** What bars the passage, with all that follows from it for the whole gate. */
export interface ITurnstileBarrier extends ITurnstileAssembly {
  /** What the gate is called. */
  name: string;

  /** The sides of the passage on which a cabinet stands. */
  cabinets: readonly ("left" | "right")[];

  /** What holds the barrier and what lets it go. */
  rig: IAutoMovieModelDeclaration<
    AutoMovieArchetypeTurnstile.Affordance,
    AutoMovieArchetypeTurnstile.Dimension
  >["rig"];
}
