# Modularization

Use the same part and group structure for every source.

## Parts and groups

Name parts by how the object is assembled and moves. Let each part own its shape and each group reference its members.

A group's frame is its subtree's physical pivot, and its rotation limit the subtree's range of motion. Link branches with a driver. Transform rigid members and [rig](rigging.md) deforming members.

## Frames and connections

Place members in their parent's frame. Keep one unit and frame inside each declaration, and convert at a named boundary.

Define each shared connection with its continuity, contact or clearance once, and have both parts consume it.

Match boundaries by direction and ordered landmarks. Compare lengths between successive marks. Equal totals can hide a reversed or shifted seam. When one side gathers, map both runs to the join and retain their separate rest lengths.

## Surface correspondence

<!-- @reference AutoMovieExport.IShapePart and the [glTF winding rules](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#meshes). -->

Keep source locations, physical connections and display vertices distinct. Map duplicates at UV or normal splits to the same physical vertex so they share its motion and count its mass once.

Carry source coordinates and winding through cuts, reflection and reindexing. After reflection, check that face winding and transformed normals still point to the intended side. Recheck attachments after a topology change. Equal vertex counts and coincident positions cannot identify the surviving face.

## Source modules

Give each part or group one generating definition, including its dimensions, frames and placements. Reuse it for repetition and reflection. Derive dependent geometry, attachments and diagnostics from their owners.

Map logical parts to source controls, generating subdomains and charts without duplicating geometry. Use one binding and material coordinate field across sewn boundaries. Touching parts may keep separate sheets.

Propagate each edit to everything that depends on it and to nothing else. Regenerate affected bindings on shape or chart edits, and inverse binds on joint or rest-frame edits. Keep unaffected bone identities on repartition.

Explain non-obvious calculation premises in comments under the project's development and [writing](../prompting/documentation.md) rules.
