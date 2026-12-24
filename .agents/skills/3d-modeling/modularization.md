# Modularization

## Parts and groups

Name parts by how the object is assembled and moves. Let each part own its shape and each group reference its members. A group's rotation limit is its subtree's range of motion. Declare a mechanical link, such as a gear or a chain, as an `IAutoMovieModelCoupling` between its joints.

## Frames and connections

Place members in their parent's frame. Keep one unit and frame inside each declaration, and convert at a named boundary.

Define each shared connection with its continuity, contact or clearance once, and have both parts consume it. Match boundaries by direction and ordered landmarks, and compare lengths between successive marks, because equal totals can hide a reversed or shifted seam. When one side gathers, map both runs to the join and retain their separate rest lengths.

Use one binding and material coordinate field across sewn boundaries. Touching parts may keep separate sheets.

## Surface correspondence

Keep source locations, physical connections and display vertices distinct. Map duplicates at UV or normal splits to the same physical vertex so they share its motion and count its mass once.

Carry source coordinates and winding through cuts, reflection and reindexing. After reflection, check that face winding and transformed normals still point to the intended side.

After a topology change, identify a surviving face by its source location, because equal vertex counts and coincident positions cannot.
