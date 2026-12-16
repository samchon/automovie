# Human preparation

## Select the work

Share one accepted neutral definition across editing and delivery for skeleton, sections, contacts, polygon display and detailed skin. Keep pose and world placement outside that definition. Declare each output's input fields and prerequisites before evaluating it.

Prepare joint frames, section curves and contact sites separately. Share repeated site reads. Follow cuts and joins that affect a requested boundary. Stop before tessellation when the generating surface answers the query. Prepare the mesh, skin binding and [appearance](appearance.md) only for consumers that need them.

## Share a rig

Prepare the joint subset once per immutable rig and detail level. Trace the level's outputs through skin influences, corrective drivers, attachments, contacts and parent chains. Preserve the mapping to canonical joints. Keep person-specific dimensions, bind transforms, controls and pose results outside the shared index lists.

Exercise two people sharing a rig at one level. Count one subset build and compare each person's requested outputs with full evaluation. Change the level and verify its own subset and the original level again.

## Reuse a prepared skin

Key each persistent result by producer identity, algorithm version and a digest of the canonical inputs it consumes. Cover every contributing table, preparation option and detail setting. Test equivalent defaults for a hit and changes to each dependency or producer version for a miss.

For asynchronous preparation, snapshot mutable inputs or hold read locks until the last read. Publish only a complete result for the still-current input revision. Preserve the last accepted entry on cancellation, failure or corruption.

Hash the entire uncompressed archive payload deterministically with SHA-256, including the header, padding and every tensor before the digest trailer. Compare bytes across independent builds. Check the byte budget before decoding. Verify the digest, format version, expected identity, tensor types, alignment and bounds before exposing restored data.

Compare cold and restored geometry, bindings, posed contacts and appearance at matching precision and detail. Exercise truncated, altered and stale archives. Include validation, copying, peak memory and retained buffers in the cost comparison.
