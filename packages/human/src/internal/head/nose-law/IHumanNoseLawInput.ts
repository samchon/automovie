/**
 * Subject-specific sagittal nasal triangle dimensions, millimetres
 * (Farkas landmarks: nasion, subnasale, pronasale).
 */
export interface IHumanNoseLawInput {
  /** Nasal height, nasion to subnasale, mm. */
  readonly height: number;
  /** Nasal tip protrusion, subnasale to pronasale, mm. */
  readonly protrusion: number;
  /** Nasal bridge length, nasion to pronasale, mm. */
  readonly bridge: number;
}
