# src/render/AutoMovieGeometryProxySource.ts#AutoMovieGeometryProxySource.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` delegates to `src/internal/proxy-source/prepareProxySource.ts#prepareProxySource`, preparing camera-independent bounds, an invalidation digest and a total-cost profitability decision for a proxy source. It applies to every admitted request and computes no mass or volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the descriptor with bounds, digest and profitability decision is produced.
- Shape construction: No new mesh is constructed; the source geometry is measured for bounds and cost.
- Spatial queries: Bounds measure the supplied geometry in its own frame without spatial search.
- Coupling: Cost, bounds and digest are coupled in the descriptor so consumers can test invalidation and profitability from one record.
- Numerical decisions: Size and cost arithmetic uses binary64 with the helper's admission limits.
- Approximation: Proxy profitability is decided from measured cost and resolution bounds without altering the exact source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call prepares one descriptor from its request with no global cache; the descriptor carries the digest used to invalidate consumers' baked proxies.

- satisfied: true

# src/render/AutoMovieGeometryProxySource.ts#AutoMovieGeometryProxySource.certifyView

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`certifyView` delegates to `src/internal/proxy-source/certifyProxyView.ts#certifyProxyView`, certifying whether a baked image proxy may replace exact geometry for a view and pass, accepting a prepared descriptor or drawn-buffer digest and radius. It covers every admitted source and view and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the certification verdict and its reasons/metrics are produced.
- Shape construction: No shape is constructed; certification compares source size and view projected error against proxy limits.
- Spatial queries: View-space projection error is estimated from source radius and view distance using the stated projective bounds.
- Coupling: Source preparation data, view parameters and pass settings are coupled in the certification so verdict matches the proxy's stored resolution.
- Numerical decisions: Projected error and bounds comparisons use binary64 and the helper's exact inequality limits.
- Approximation: The certification bounds the image proxy error rather than recomputing exact geometry; the certificate is the documented conservative bound.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call reads the source descriptor or drawn-buffer data directly without rebuilding a descriptor and keeps no cache; repeated equal inputs return equal certification.

- satisfied: true
