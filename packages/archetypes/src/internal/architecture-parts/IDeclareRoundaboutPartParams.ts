import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a playground roundabout as a reusable part. */
export interface IDeclareRoundaboutPartParams
  extends Partial<
    Record<Exclude<AutoMovieArchetypeRoundabout.Dimension, "barReach">, PartMeasure>
  > {
  /** Number of upright grab bars evenly spaced around the disc (>= 1). Default `4`. */
  readonly bars?: number;

  /** Color overrides over `FIXTURE_COLORS.roundabout`. */
  readonly colors?: Readonly<
    Partial<Record<"spindle" | "platform" | "bar", string>>
  >;
}
