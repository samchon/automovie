import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";

type Value = IAutoMovieModelDeclaration.IBind<
  number,
  AutoMovieArchetypeStorage.Dimension
>;

/** What the parts of a piece of storage read of its case. */
export interface IStorageCase {
  /** From the floor to the sides' lower edge. */
  readonly foot: Value;

  /** From there to the lower edge of the doors or of the lowest drawer. */
  readonly below: Value;

  /** From that edge to the top. */
  readonly tall: Value;

  /** From the rear to the front edge of the sides. */
  readonly deep: Value;

  /** Between the sides. */
  readonly inner: Value;

  /** Its lowest board, and how high that is. */
  readonly floor: Readonly<{ part: "bottom" | "plinth"; height: Value }>;

  /** The color of each part. */
  readonly colors: Readonly<Record<AutoMovieArchetypeStorage.Colored, string>>;

  /** The surface that every board shares. */
  readonly finish: Readonly<Pick<IAutoMovieModelElement, "surface" | "roughness">>;
}
