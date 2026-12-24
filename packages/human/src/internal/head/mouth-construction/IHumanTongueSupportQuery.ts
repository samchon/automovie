/** A tongue section's place and vertical span, millimetres, asked for the room between the crowns. */
export interface IHumanTongueSupportQuery {
  /** Place along the tongue. */
  x: number;

  /** Height of the section's underside. */
  from: number;

  /** Height of the section's dorsum. */
  to: number;
}
