# Qualify a recipient

Test both glTF and GLB. Move each delivery to another directory to expose dependencies on the original location.

Require an untruncated Khronos validator report with zero errors and zero warnings.

Decode the delivery with an independent library. Import it with each consumer's reader and play the animation through its mixer. Use Render's [export suites](../../../../render/src/internal/export-gltf) for Three.js.

## Compare playback

Check keys and interior instants for drift, including nonlinear conversions between field of view and focal length.

Require exact agreement where specified. For approximate comparisons near zero, justify a positive absolute tolerance in the encoded units.

## Check the comparison

Corrupt one property without triggering a validator error or warning. Require the comparison to fail on that property.

Model a recipient defect from the reader's source. Require the observed result to match that model. Fail the check if the reader changes before the disclosure does.

Record reader versions, supported features and unverified paths in the [recipient comparison](../../../docs/export.md#compare-recipient-formats).
