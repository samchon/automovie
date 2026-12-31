import type { IProxySourceDescriptor } from "../internal/proxy-source/IProxySourceDescriptor";
import type { IProxySourceRequest } from "../internal/proxy-source/IProxySourceRequest";
import type { IProxyViewCertification } from "../internal/proxy-source/IProxyViewCertification";
import type { IProxyViewRequest } from "../internal/proxy-source/IProxyViewRequest";
import type { IProxyViewSource } from "../internal/proxy-source/IProxyViewSource";
import { certifyProxyView } from "../internal/proxy-source/certifyProxyView";
import { prepareProxySource } from "../internal/proxy-source/prepareProxySource";

/** Camera-independent proxy source descriptors, invalidation digests, and view certification (#8764). */
export namespace AutoMovieGeometryProxySource {
  export type IRequest = IProxySourceRequest;
  export type IDescriptor = IProxySourceDescriptor;
  export type ISource = IProxyViewSource;
  export type IView = IProxyViewRequest;
  export type ICertification = IProxyViewCertification;

  /** Prepare camera-independent bounds, invalidation digest, and total-cost profitability decision. */
  export function prepare(request: IRequest): IDescriptor {
    return prepareProxySource(request);
  }

  /**
   * Certify whether a baked image proxy may replace exact geometry for a view and pass.
   * A descriptor from `prepare` is a source. So are the digest and radius of drawn buffers.
   */
  export function certifyView(
    source: ISource,
    view: IView,
  ): ICertification {
    return certifyProxyView(source, view);
  }
}
