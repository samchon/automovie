/** The second at which two things began to touch. */
export interface IFirstTouch {
  readonly second: number;

  /** Whether they touched from the least second on, so that nothing is known of their coming together. */
  readonly isOpen: boolean;

  /** End of the accepted crossing bracket when the answer precedes the zero. */
  readonly through?: number;
}
