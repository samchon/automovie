# Lofting

Declare related sections and guides, and let a [shared operation](construction.md#shared-operations) build the surface. Choose lofting by [representation](construction.md#representation), and assign parts under [Modularization](../modularization.md).

## One section family

Define the path, section planes, frames and stations from independent [dimensions](construction.md#dimensions). Derive guides from the family and spans from corresponding feature parameters. Constrain the joins.

A bone-relative family can take sections normal to its path, carried by a rotation-minimizing frame. On closed sections, align the starting landmark and traversal direction before matching corresponding features. Trace the guides for unintended twist.

Declare the common plane and each contributing curve's plane and frame map. Verify the maps and use each published measurement's prescribed plane.

Define a conic loft by front and side outlines, an axis and fullness, the bulge of each station's conic arc between outline points. Check the loft against measured section dimensions.

Preserve grooves, creases and valleys with longitudinal inflection lines. Fit each section to the actual surface and preserve its concavities.

Each section must be star-shaped about the path point: every ray from it meets the section once. Join a feature that folds back as a separate family under [connections](#connections).

Fit and reflect one half of a symmetric section, with both endpoints constrained to the symmetry plane.

Choose a curve representation that preserves continuity and fullness. Reconcile measured guide intersections from sections, obliques and outlines before interpolation. Distinguish waypoints, control points and evaluated points.

## Composition before lofting

Compose shared 2D pieces in their declared plane and frame before lofting. Keep the controls, maps and profile correspondence. Preserve components, concavities, holes and topology changes.

Choose sections, sweeps, curve networks or volume operations by the geometry and editing requirements. A named part may occupy a subdomain. Verify exact conversions and the stated bounds of approximations against independent expectations.

### Reliefs

Offset the skin by one height per point along the cast. Build the height and all blended target fields from C2 functions, and keep the entire nonzero height field inside the relief's declared region.

Exclude grazing cast rays from observations. Use an inflection line or a separate family for a form the cast cannot observe.

A one-height relief cannot overhang. For surface steps, inspect relief edges, fades and control spacing. Move concavities the wall can express into inflection lines.

## Closed ends

Close an exposed end with rings from the last section to the pole, matching the wall's slope and curvature. Keep a hidden closure inside the covering surface.

## Connections

Define each connection before lofting. Supply its port curves or intersection seed, domains, correspondence, frames and available transverse data. Seed a traced intersection from shared landmarks.

For a smooth join, supply one shared boundary and compatible transverse derivatives, accounting for parameter direction and scale. Preserve declared creases, and check seams, orientation and self-intersections.

Check each port band's topology, regularity and continuity. Apply C2 or G2 only where promised and report unavailable support.

## Sampling

For physical spacing, place stations and knots by arc length. Equal parameter steps need not cover equal distances.

Match knot spacing to the wall's feature scale. Closer knots can reproduce surface steps. Use inflection lines or reliefs for finer features.

## Fitting and verification

Before fitting, construct each value geometry gives in closed form, such as an inflection's tangent from its neighboring anchors.

Fair measured sections at the intended feature scale before fitting conic arcs. Use the remaining arcs to locate outlines and inflection lines. Compare clay renders of the loft and source with matched cameras.

Fit named coefficients after registration under matched measurement conditions. Preserve independent dimensions. Hold out shapes, sections or views. Check for local regressions.

Check every section at stored precision and keep a margin from the operator's admission limits.

When a fit misses, find what binds it before refitting:

- a layout that cannot express the section;
- too few knots along the path;
- a constraint that holds the fit off the data;
- a weighting that favors another region.

When one part of a fitted family changes, such as a relief, refit that part alone on the stored wall beneath it. Refitting the whole family, or starting from an earlier stored state, drops every later correction without a diagnostic. When a correct change moves the wall beneath a relief, cutter or band, refit that part on the new wall and measure the relief's density again. Never revert the wall to keep a fitted part.

Trace the same observations through sampling, fitting and refinement to the displayed surface. Isolate any downstream loss instead of compensating with shape coefficients. Accept the result through [form inspection](../inspection.md).
