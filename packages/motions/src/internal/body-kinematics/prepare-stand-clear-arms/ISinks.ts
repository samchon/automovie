/**
 * Whether a side's hand, hung at an abduction, sinks its digits into the body
 * in one stance.
 */
export interface ISinks {
  left: (abduction: number) => boolean;
  right: (abduction: number) => boolean;
}
