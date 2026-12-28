---
name: geometry
description: Builds and queries curves, surfaces, solids, garment cuts and model layouts from admitted definitions, and reads joint ranges.
---

# Geometry

## Construction

- Use the generating law as the authority. A consumer's mesh, sampled ring or hull can lose trim, orientation or exact position. Samples taken before a join or trim cannot verify the result.
- When [sharing geometry](../../../../../.agents/skills/optimization/work.md#representation), keep vertices and connectivity in the part's frame, build a symmetric part once and share one topology across a family with identical connectivity. Reverse face winding under reflection and map each witness back to its occurrence and source face.
- Apply operators in authored order. A join depends on every face it can intersect, including faces published after its last run. A rejected join leaves no vertex, seam or extreme behind.
- Combine solids that can be tangent or coincide by signed distance. At those contacts there is no intersection curve to trace.
- Measure each dropped sample against the chord that replaces it, because an angular limit alone misses a shallow ridge.
- Match the runs of a seam by fraction of arc length between notches, never by equal curve parameters. For gathers, keep both flat lengths.
- Read the height of a face from the dimension that states it, because subtracting and adding a thickness can change its rounding.
- Record provenance before compaction removes the rows it refers to, and compute extrema over the published rows only.

## Queries

- Give callers prepared spatial, loft, winding and skin queries to reuse across the probes of one request, traversing only the active frontier via compact adjacency rather than full scans per step.
- Certify pruning bounds outward. Skip candidates only when a certified bound excludes them. Break geometric ties in declared order.
- Measure separation to the consumer's tolerance with a witness point on each surface.
- Refit a mesh hierarchy in place when only coordinates change, keeping original triangle ordinals so witnesses still name their faces.

## Layouts

- Identify each result by occurrence and role, because a part and a contact can share a name.
- Check layout relations even between fixed objects outside the simulation.
- Derive the mating features from the connection, so that a dimension edit moves both sides together.
- If a cut or missing part invalidates a connection, mass, constraint or site, omit the affected item, name the cause and build the rest.
- After an edit, check both the region a part left and the region it now occupies, with the space its moving parts sweep.
- Key a measurement by whether it was supplied or drawn, because equal numbers can carry different limits.
- The `affected` query returns an upper bound, so the caller verifies actual reads.

## Joint ranges

- For every clamp, projection, score and validation, read coordinate ranges through `AutoMovieGeometryRigRoomOperations.roomOf`. A range can depend on another coordinate. Read the shared boundary of both ball swings through `swingOf`.
- Evaluate the model at the requested value even beyond a stop. Report the exceeded limit alongside the pose.
