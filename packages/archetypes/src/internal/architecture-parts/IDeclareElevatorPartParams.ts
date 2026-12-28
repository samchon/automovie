import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import type { ELEVATOR_CARS } from "../passenger-conveyance/ELEVATOR_CARS";
import type { ELEVATOR_DOORS } from "../passenger-conveyance/ELEVATOR_DOORS";

/** Parameters for declaring a passenger elevator car and landing doors as a part. */
export interface IDeclareElevatorPartParams
  extends Partial<
    Record<
      Exclude<AutoMovieArchetypeElevator.Dimension, "height" | "doorHeight">,
      PartMeasure
    >
  > {
  /** Wall, floor and roof thickness in metres. Default `0.05`. */
  readonly wall?: number;

  /** Door panel thickness in metres. Default `0.03`. */
  readonly leaf?: number;

  /** KONE nominal car height in mm (`"2100"`..`"2400"`). Default `"2200"`. */
  readonly car?: keyof typeof ELEVATOR_CARS;

  /** KONE nominal doorway height in mm (`"2000"`..`"2300"`). Default `"2100"`. */
  readonly doorway?: keyof typeof ELEVATOR_DOORS;

  /** Custom car and doorway clear heights in metres. */
  readonly heights?: { readonly car: number; readonly door: number };

  /** Door leaf arrangement from `-X` to `+X`. Default centre-opening pair. */
  readonly leaves?: readonly AutoMovieArchetypeElevator.ILeaf[];

  /** Lateral offset of the doorway centre toward `+X` in metres. Default `0`. */
  readonly aside?: number;

  /** Whether the car also has a matching rear door in place of the back wall. Default `false`. */
  readonly rear?: boolean;

  /** Optional interior riders' floor-button panel. */
  readonly panel?: AutoMovieArchetypeElevator.IPanel;

  /** Color overrides over `ELEVATOR_COLORS`. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeElevator.Colored, string>>
  >;
}
