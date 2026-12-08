import type { Reader as PrepareInstancePostureReader } from "./Reader";

/**
 * The body identity and posture function of the template member.
 */
export interface ITemplate<Body extends object> {
  /**
   * Body object shared by both members.
   */
  body: Body;

  /**
   * The template's placed posture reader, when available.
   */
  posture?: PrepareInstancePostureReader;
}
