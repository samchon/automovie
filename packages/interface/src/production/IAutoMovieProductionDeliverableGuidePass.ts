import type { AutoMovieGuidePass } from "../cinematics/AutoMovieGuidePass";

/** One structural render pass delivered as its own output. */
export interface IAutoMovieProductionDeliverableGuidePass {
  /** Non-blank id, unique within this production. */
  id: string;

  /** Output class. */
  kind: "guide-pass";

  /**
   * The structural pass this deliverable renders. Declare one deliverable per
   * pass, so depth, normal, mask, outline and pose outputs stay apart.
   */
  pass: Exclude<AutoMovieGuidePass, "beauty">;

  /** Whether final compilation requires the deliverable. */
  required: boolean;
}
