import type { IPasses } from "../leg-solving/IPasses";

/** What was found while a flight was found, without the place at which it is told. */
export interface IKeptFinding {
  /**
   * The place of its statement in `IFlightInput.statements` for a doubt about a frame of an influence, or `null` for
   * what Physics has told, whose words name numbers of the staging.
   */
  readonly statement: number | null;

  /** The finding. */
  readonly finding: IPasses.IFinding;
}
