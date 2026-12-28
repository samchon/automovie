import type { AutoMovieArchetypeBellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a swinging civic bell in an open timber frame as a part. */
export interface IDeclareBellFramePartParams
  extends Partial<
    Record<Exclude<AutoMovieArchetypeBellFrame.Dimension, "clapperDrop">, PartMeasure>
  > {
  /** Bell profile and ironwork proportion overrides over `BELL_PROFILE`. */
  readonly bell?: Partial<AutoMovieArchetypeBellFrame.IBellForm>;

  /** Color overrides over `FIXTURE_COLORS.bellFrame`. */
  readonly colors?: Readonly<
    Partial<Record<"plinth" | "timber" | "canopy" | "bell" | "lip" | "iron", string>>
  >;
}
