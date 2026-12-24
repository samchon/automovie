import type {
  IAutoMovieRigCoordinate,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBentPart } from "./IBentPart";

/** A joint of one coordinate that follows from a declaration and is not stated itself. */
export interface IMadeJoint {
  readonly id: string;

  readonly kind: "crank" | "hinge" | "slider";

  /** Gives the joint that it rides, once everything that carries a part is known. */
  readonly parent: () => string | null;

  /** Its place at rest in the model. */
  readonly frame: IAutoMovieTransform;

  /** What it moves along or about, in its own frame. */
  readonly direction: IAutoMovieVector3;

  /** Values that it takes, `null` for one that turns without end. */
  readonly range: readonly [number, number] | null;

  /** What it follows. Absent, it is free. */
  readonly follows?: {
    readonly by: IAutoMovieRigCoordinate;
    readonly rows: readonly IBentPart.IRow[];
    readonly repeats?: true;
  };

  /** The place in the declaration that it comes from. */
  readonly path: readonly (string | number)[];
}
