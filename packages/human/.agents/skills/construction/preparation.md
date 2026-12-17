# Human preparation

## Select the work

Share one accepted neutral definition across editing and delivery for skeleton, sections, contacts, polygon display and detailed skin. Keep pose and world placement separate.

Declare each output’s prerequisites. Prepare joint frames, section curves and contact sites separately. Share repeated reads and account for cuts and joins at the requested boundary.

Stop before tessellation when the surface formula suffices. Prepare mesh, binding and [appearance](appearance.md) only for their consumers.

For a calibrated body, take the mesh, both sides' frames, eye pieces, lid margins and mouth from one `AutoMovieHumanPreparedSkin.bodyInputs` call. Pass the same mesh, frames and options to `identity` and `prepare`.

## Preserve material coordinates

Measure construction stations in the declared units along the surface. For a shared ring, record how its meridians determine the common station. Remove unreferenced rows before normalizing each retained chart. Remap attachments and preserve distinct seam coordinates at coincident positions.

Preserve internal landmarks on a continuous chart. The outer weld, lash roots and posterior contact line of a lid serve different consumers. Record their locations while the profile still identifies them and apply the same station transform as the retained vertices. Check that the restored attachment follows the intended line during closure.

## Share a rig

Prepare the joint subset once per immutable rig and detail level. Trace requested outputs through skin influences, corrective drivers, attachments, contacts and parent chains.

Map the subset to canonical joints. Keep individual dimensions, bind transforms, controls and poses outside the shared index lists.

Exercise two people sharing a rig at one level. Count one subset build and compare each person's requested outputs with full evaluation. Change the level and verify its own subset and the original level again.

## Round to stored precision

Round skin weights to their stored values before baking correctives, lid, jaw and viseme targets or self-contact, so inverse skinning uses the runtime's weights. Round rest positions and normals before fitting tongue contacts.

Apportion each vertex's rounded weights by largest remainder so that the stored integers sum to full scale. Rounding each weight alone can break the sum.

Require rounding to be idempotent. A decoded skin must match the cold one bit for bit and encode to the same bytes.

## Reuse a prepared skin

Key persistent results by producer, algorithm version and a digest of consumed inputs. Include contributing tables, options and detail settings.

A key taken before construction must cover every table that construction reads. A key over the realized mesh and frames needs only the tables that preparation reads afterwards.

Test equivalent defaults for a hit. Change each dependency and the producer version separately to check for misses.

## Publish a revision

For asynchronous preparation, snapshot mutable inputs or hold read locks until the last read. Publish only a complete result for the still-current input revision. Preserve the last accepted entry on cancellation, failure or corruption.

## Restore an archive

Hash the full uncompressed payload with SHA-256, including the header, padding and every tensor before the digest trailer. Compare bytes across independent builds.

Check the byte budget before decoding. Verify digest, format version, identity, tensor types, alignment and bounds before exposing restored data.

Bound a compressed tensor's declared size by its stored bytes before allocating. Refuse a stream that inflates to fewer or more bytes than declared.

Omit material coordinates only from an archive used for drawing alone. Such a skin must refuse coordinate lookups and self-contact.

Compare cold and restored geometry, bindings, posed contacts and appearance at matching precision and detail. Exercise truncated, altered and stale archives. Include validation, copying, peak memory and retained buffers in the cost comparison.
