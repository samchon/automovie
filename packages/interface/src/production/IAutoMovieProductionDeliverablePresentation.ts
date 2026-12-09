/** A preview, the feature, its captions or its audio mix. */
export interface IAutoMovieProductionDeliverablePresentation {
  /** Non-blank id, unique within this production. */
  id: string;

  /** Output class. */
  kind: "preview" | "feature" | "captions" | "audio-mix";

  /** Whether final compilation requires the deliverable. */
  required: boolean;
}
