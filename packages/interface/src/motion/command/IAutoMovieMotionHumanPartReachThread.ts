import type { IAutoMovieCompilerReference } from "../../compiler";
import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/** Pass a body part through a garment opening. */
export interface IAutoMovieMotionHumanPartReachThread<
  Instant extends string = string,
> {
  /** Bind this operation on its reached action. */
  readonly type: "reachThread";

  /** Live arguments on the shared action clock. */
  readonly props: Omit<IAutoMovieMotionHumanReach.IThread<Instant>, "phases" | "material"> & {
    /**
     * Read the same named garment and opening from an independent holder
     * performance. Refuse cycles, missing topology and insufficient coverage.
     * The compiler prepares the rim and particle trajectories once.
     */
    readonly material?: {
      readonly performance: IAutoMovieCompilerReference<"performance">;
      readonly ready: Instant;
      /** Material coordinates come from the selected performance at the requested time. */
      readonly particles?: never;
    } & (
      | { readonly type: "rim" }
      | ({ readonly type: "trouser" } & Pick<IAutoMovieMotionHumanReach.IThreadTrouser<Instant>, "cuff" | "crossing">)
      | ({ readonly type: "glove" } & Pick<IAutoMovieMotionHumanReach.IThreadGlove, "restTriangles" | "stalls">)
      | { readonly type: "sock" }
    );
  };
}
