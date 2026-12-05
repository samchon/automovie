import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import type { KeyboardHardwareDrawContact } from "./KeyboardHardwareDrawContact";
import type { KeyboardHardwareDimension } from "./KeyboardHardwareDimension";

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
