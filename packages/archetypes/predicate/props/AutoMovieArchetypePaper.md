# src/props/AutoMovieArchetypePaper.ts#AutoMovieArchetypePaper.create

## @evidence contracts/development/common.md#meaningful-documentation

Build the selected paper format. The default sheet and folded map use their own dimension bands and contact geometry. The result supplies the typed stock model or null with findings on the authored inputs.

## @evidence contracts/development/implementation.md#principled-implementation

The producer uses `prepareStationeryDraw` for the selected bands, catalogue choices, and authored dimensions. It preserves the recorded units and model choices and collects independent findings before constructing drawable geometry.

## @evidence contracts/development/implementation.md#efficient-algorithms

A successful draw supplies one builder and its prepared dimensions. Geometry construction consumes those dimensions in one pass.
