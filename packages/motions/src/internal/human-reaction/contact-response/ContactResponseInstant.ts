/**
 * The instants of a struck body's response: its start, the stroke's start and
 * peak, the relaxation's start and its end.
 */
export type ContactResponseInstant =
  | "start"
  | "strokeStart"
  | "stroke"
  | "relax"
  | "end";
