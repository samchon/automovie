---
name: geometry
description: Builds and queries curves, surfaces, solids, garment cuts and model layouts from admitted definitions, and reads joint ranges.
---

# Geometry

## Construction

- Keep the generating law as the source of truth. A mesh, sampled ring or hull is a view for one consumer, and loses the trim, orientation or exact position the law still holds. A sample of an untrimmed source proves nothing about the surface after a join or trim.
- When [sharing geometry](../../../../../.agents/skills/optimization/work.md#representation), keep vertices and connectivity in the part's frame. Reverse face winding under reflection and map each witness back to its occurrence and source face.
- Apply operators in authored order. A join depends on every face it can intersect, including faces published after its last run. A rejected join leaves no vertex, seam or extreme behind.
- Combine solids that can run tangent or coincide by signed distance, because no intersection curve exists there to trace.
- Measure each dropped sample against the chord that replaces it, because an angular limit alone misses a shallow ridge.
- Match the runs of a seam by fraction of arc length between notches, never by equal curve parameters. For gathers, keep both flat lengths.
- Read the height of a face from the dimension that states it, because subtracting and adding a thickness can change its rounding.
- Record provenance before compaction removes the rows it refers to, and compute extrema over the published rows only.

## Queries

- Expose prepared spatial, loft, winding and skin query structures through the public package root so callers reuse them across repeated probes within one request without importing `src/internal/`.
- Certify pruning bounds outward and break geometric ties in declared order, so no candidate is skipped unless a certified bound excludes it.
- Measure separation to the consumer's tolerance with a witness point on each surface.
- Refit a mesh hierarchy in place when only coordinates change, keeping original triangle ordinals so witnesses still name their faces.

## Layouts

- Identify each result by occurrence and role, because a part and a contact can share a name.
- Check layout relationships also between fixed objects that no simulation reads.
- Derive the mating features from the connection, so that a dimension edit moves both sides together.
- When a cut or a missing part removes what a connection, mass, constraint or site needs, leave that out, name the cause and build the rest.
- After an edit, check both the region a part left and the region it now occupies, with the space its moving parts sweep.
- Key a measurement by whether it was supplied or drawn, because equal numbers can carry different limits.
- The `affected` query returns an upper bound, so the caller verifies actual reads.

## Joint ranges

- In every clamp, projection, score and validation, read the range of a rig coordinate through `AutoMovieGeometryRigRoomOperations.roomOf`, because it can depend on another coordinate, and the border that both swings of a ball share through `swingOf`.
- Evaluate a model at the requested value, also past a stop, and name the passed limit beside the pose.
