/**
 * The closed shot-size vocabulary accepted by a camera frame action.
 *
 * - `wide`: Shows the subject small in its surroundings.
 * - `full`: Frames the subject's full body.
 * - `medium`: Frames the subject from the waist up.
 * - `close`: Fills the frame with the subject's head and shoulders.
 *
 * @todo Waits for the engine to report the begin, end and impact of any
 *   constraint. Then a declaration with its arguments, or a schedule over
 *   resources, replaces this type.
 */
export type AutoMovieCameraFraming =
  | "wide"
  | "full"
  | "medium"
  | "close";
