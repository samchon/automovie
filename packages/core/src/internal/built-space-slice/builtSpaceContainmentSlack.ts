/**
 * Slack, in a half-space plane's own scale, within which a point counts as on
 * the plane: metres only for unit normals.
 *
 * builtSpaceContainsPoint admits a point this far outside a cell plane, and
 * builtSpaceSliceBoundary cuts a cell's plan section with the same slack, so a
 * cell's section and its containment never disagree about which points it
 * holds.
 */
export const builtSpaceContainmentSlack: number = 1e-9;
