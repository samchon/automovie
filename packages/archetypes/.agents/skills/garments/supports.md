# Supports and solid parts

Declare where the item rests on a hanger, where a hand can grip it and which regions support it when worn. Leave grip, release and fastening actions to Motions.

State which edges each closure joins and which opening stays free. Choose the closure by construction, such as `AutoMovieArchetypeGarmentClosure.button` or `AutoMovieArchetypeGarmentClosure.zipper`.

## Hardware

Give every fastener site its rigid part in `solids`. Attach buttons, sliders, buckles and rivets to their sites so a hand takes the hardware.

Declare shape, offset, turn and material in `IAutoMovieGarmentSolid`. Give the mass directly or supply the density for the compiler to derive it.

For moving hardware, use a `ledge` site and list its `stops` in closing order. Give each stop its `closure` and `at`. The site and its solids follow the last shut stop or stay at the initial position if none is shut.

Mark unmeasured fastener sizes, densities and finishes as `ESTIMATE`. Let authors replace them through family parameters.
