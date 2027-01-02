# Supports and solid parts

Declare where the item rests on a hanger, where a hand can grip it and which regions support it when worn. Leave grip, release and fastening actions to Motions.

State which edges each closure joins and which opening stays free. Declare closures with `AutoMovieArchetypeGarmentClosure`.

## Hardware

Give every fastener site its rigid part in `solids` so a hand taking the site takes the hardware.

Declare shape, offset, turn and material in `IAutoMovieGarmentSolid`. Match the [finish and attachment](../construction/materials.md) to the panel frame and preserve the fastening point through changes of pose.

For moving hardware, use a `ledge` site with `stops` in closing order, each specifying `closure` and `at`. Require the site and its solids to follow the last shut stop or stay at `at` when none is shut.

Mark unmeasured fastener sizes and finishes as `ESTIMATE` and expose them for author override through template parameters.
