---
name: geometry
description: Builds and queries curves, surfaces, solids, garment cuts and model layouts from admitted definitions and solves joint chains.
---

# Geometry

Keep the generating law as the source of truth. A mesh, a sampled ring or a hull is a derived view for one consumer and can lose the trim, orientation or exact position the law still holds.

Solve joint chains under [Chains](chains.md).

## Construct

- Give each representation one native unit and frame, and convert once at the publishing boundary.
- Apply operators in authored order. A rejected join leaves no vertex, seam or extreme behind. A join depends on every face it can intersect, including faces published after its last run.
- Where joined surfaces can run tangent or coincide, combine the solids by signed distance, because no intersection curve exists there to trace. Leave each operand unchanged beyond the blend radius.
- Measure each dropped sample against the chord that replaces it, because an angular limit alone misses a shallow ridge. Keep every required feature line.
- Match the runs of a seam by fraction of arc length between notches, never by equal curve parameters. For gathers, keep both flat lengths.
- Integrate mass over the occupied volume, excluding cavities and counting shared material once.
- Record provenance, such as source owner, chart coordinates and orientation, before compaction removes the rows it refers to, and compute extrema over the published rows only.

## Query

Screen distant pairs by a bound, then measure signed separation to the tolerance of the consumer, with a witness point on each surface. Report clearance only when a support plane separates the pair. When a search does not converge, return the best separation it reached together with that fact.

## Lay out models and environments

- Identify each result by occurrence and role, because a part and a contact can share a name.
- Check layout relationships also between fixed objects that no simulation reads.
- Derive the mating features from the connection, so a dimension edit moves both sides together.
- When a cut or a missing part removes what a connection, mass, constraint or site needs, leave that out, name the cause and build the rest.
- After a local edit, check both the region the part left and the region it now occupies, with the space its moving parts sweep.

## Order shared calculations

Declare a prerequisite for every ordering a result needs, including effects and checks that must precede it. The `affected` query returns an upper bound, so the caller verifies actual reads.
