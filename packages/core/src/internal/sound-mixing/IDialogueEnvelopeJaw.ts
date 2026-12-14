export interface IDialogueEnvelopeJaw {
  /**
   * Frame level at or below which the jaw stays closed, in dBFS.
   */
  floorDbfs: number;

  /**
   * Frame level at or above which the jaw opens fully, in dBFS.
   */
  fullDbfs: number;

  /**
   * The full speech opening, in millimetres at the incisors.
   */
  maximumOpeningMm: number;
}
