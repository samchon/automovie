# Qualify a recipient

Test both glTF and GLB after moving each delivery to another directory.

Require an untruncated Khronos validator report with zero errors and zero warnings.

Decode the delivery with an independent library. Import it with each consumer's reader and play the animation through its mixer. Use Render's [export suites](../../../../render/src/internal/export-gltf) for Three.js as a read-only reference.

## Compare playback

Check keys and interior instants for drift, including nonlinear property conversions.

Require exact agreement where specified. For approximate comparisons near zero, justify a positive absolute tolerance in the encoded units.

## Check the comparison

Corrupt one property without triggering a validator error or warning. Require the comparison to fail on that property.

Model a recipient defect from the reader's source. Require the observed result to match that model. Fail the check if the reader changes before the disclosure does.

Record reader versions, supported features and unverified paths in the [recipient comparison](../../../docs/export.md#compare-recipient-formats).
