# Qualify a recipient

Test both glTF and GLB. Move each delivery to another directory to expose dependencies on the original location.

Require an untruncated Khronos validator report with zero errors and zero warnings.

Decode the delivery with an independent library. Import it with each consumer's reader and play the animation through its mixer. Use Render's [export suites](../../../../render/src/internal/export-gltf) for Three.js.

## Compare playback

Check keys and interior instants. A nonlinear conversion such as deriving focal length from field of view can agree at keys and drift between them.

Require exact agreement where specified. For approximate comparisons near zero, justify a positive absolute tolerance in the encoded units.

## Check the comparison

Corrupt one property without triggering a validator error or warning. Require the comparison to fail on that property.

Model a recipient defect from the reader's source. Require the observed result to match that model so a reader fix fails the check until the disclosure changes.

Record reader versions, supported features and unverified paths in the [recipient comparison](../../../docs/export.md#compare-recipient-formats).
