/**
 * One way an encoded delivery file differs from the profile it must carry, as
 * `auditDeliveryProfile` records it in the render report.
 *
 * `field` is the profile field that `render` names, such as
 * `color.resolved.kind` or `sampleRate`; `track` when the file holds another
 * number of tracks than were written; or `probe` when the file's boxes could
 * not be read. `expected` and `observed` are the values as `render` spells
 * them.
 */
export interface IDeliveryProfileFinding {
  /**
   * The track the finding concerns.
   */
  media: "video" | "audio";

  /**
   * The profile field that differs.
   */
  field: string;

  /**
   * The value the profile requires.
   */
  expected: string;

  /**
   * The value the file holds.
   */
  observed: string;
}
