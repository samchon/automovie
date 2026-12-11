# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IResult

## @evidence contracts/development/common.md#meaningful-documentation

A fixture outcome carries a pose plan and typed motion findings on a refused request.

## @evidence contracts/development/design.md#principled-representation

A refused command can preserve installed pose or completed trips and cues using the same position reader as admitted motion.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The alias reuses the shared result and existing entity plan.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyorResult

## @evidence contracts/development/common.md#meaningful-documentation

An admitted conveyor carries band, tread and rail readers. A refused conveyor carries the installed pose and originating findings.

## @evidence contracts/development/design.md#principled-representation

Distinct branch values prevent an author from treating the held fixture as an operational band.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The result composes the common envelope with the existing conveyor and entity plan types.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyor

## @evidence contracts/development/common.md#meaningful-documentation

The running conveyor exposes its entity plan and matching tread and rail readers.

## @evidence contracts/development/design.md#principled-representation

Each reader uses the same band travel and film clock as the displayed plan.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The payload contains the three consumers of the prepared running band.
