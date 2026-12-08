import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { KeyboardHardwareDimension } from "./KeyboardHardwareDimension";
import type { KeyboardHardwareDrawContact } from "./KeyboardHardwareDrawContact";

/**
 * What draw prepares for its caller.
 */
export interface IKeyboardHardwareDrawResult<Id extends string> {
  /**
   * The prepared `builder` this call returns.
   */
  builder: AutoMovieArchetypeBuilder<KeyboardHardwareDrawContact | Id, KeyboardHardwareDimension>;

  /**
   * The prepared `d` this call returns.
   */
  d: Record<KeyboardHardwareDimension, number>;
}
