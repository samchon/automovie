import type { IProxySourceDescriptor } from "./IProxySourceDescriptor";

/**
 * What a view decision reads of a proxy source (#8764).
 *
 * A prepared descriptor has it. A renderer that already holds the drawn buffers states
 * the same facts of them without preparing the model again.
 */
export interface IProxyViewSource
  extends Pick<IProxySourceDescriptor, "eligible" | "digest"> {
  readonly bounds: {
    /** Bound of the source about the point that the view directions and depths refer to. */
    readonly sphere: { readonly radius: number };
  };
}
