# src/generation/AutoMovieHumanSkinCutLoop.ts#AutoMovieHumanSkinCutLoop.shares

## @evidence contracts/development/common.md#meaningful-documentation

Returns shares at the first contact of each ray, or a surface error for its centre or reach.

## @evidence contracts/development/implementation.md#principled-implementation

The centre must start on the part's side. Each ray needs a first sign change within the declared reach before bisection.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each returned share is sampled and refined once. A missing ray cannot produce a partial loop.
