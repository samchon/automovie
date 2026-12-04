# src/entity/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.IImprintContact

## @evidence contracts/development/common.md#meaningful-documentation

The section names the wheel's spin link, gives its constant load in newtons and supplies a fixed world-grid outline over a half-open film interval.

## @evidence contracts/development/design.md#principled-representation

The link identifies the actual placed wheel. The interval fixes the press and release seconds independently of render sampling.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The section extends the standard film interval. Load and outline are authored, while the drive plan supplies the wheel pose.

# src/entity/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.IImprint

## @evidence contracts/development/common.md#meaningful-documentation

The input binds ordered tyre patches to a road-car drive, its original support and the Engine imprint material.

## @evidence contracts/development/design.md#principled-representation

The prepared drive fixes the entity and film interval, and the sheet provides the wheel radius. The scope is a road-car sheet with placed spin links.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The input reuses the drive plan and existing road, car and material types. It does not carry another geometry or deformation model.

# src/entity/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.imprint

## @evidence contracts/development/common.md#meaningful-documentation

The wheel section presses once at its authored start and remains in the ground history. Each loaded outline encloses the displayed tread on the original road. A later Ackermann drive can use the history's `at` reader as its `surface` to fit its tyre supports on the marked road.

## @evidence contracts/development/implementation.md#principled-implementation

The projection of world vertical into a posed wheel's plane gives the direction from its lowest circular tread point to its centre. A contact is admitted only when this point lies on the original support within the rigid film bound and inside the authored outline. The Engine imprint determines material response and section persistence.

## @evidence contracts/development/implementation.md#efficient-algorithms

The drive's spin links and local axes are bound during preparation. One selected-link pose read provides all loaded wheels at each distinct section start. The returned history samples the prepared Engine imprint without reading the drive again.
