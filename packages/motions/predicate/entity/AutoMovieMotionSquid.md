# src/entity/AutoMovieMotionSquid.ts#AutoMovieMotionSquid.IJet

## @evidence contracts/development/common.md#meaningful-documentation

The type adds one optional pulse index to the authored mantle and funnel dimensions, scales, phase durations and initial course. Its zero-based range is explicit.

## @evidence contracts/development/design.md#principled-representation

An absent reversal describes the existing straight swim. One pulse index identifies the only allowed change in thrust, with the initial world direction and fixed body frame supplied by the shared jet inputs. The engine admits the index and validates the mantle, water and timing inputs.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The template uses the engine's existing pulse inputs and adds the squid's reversible nozzle as a single index. The common jet kernel owns both the ordinary pulse and the opposing powered phase.

# src/entity/AutoMovieMotionSquid.ts#AutoMovieMotionSquid.jet

## @evidence contracts/development/common.md#meaningful-documentation

The declaration names the mantle and funnel model, units, initial settled speed, body-frame orientation, film-second reads, and range of the optional pulse reversal. Oblique steering and escape from rest are described as separate motion.

## @evidence contracts/development/implementation.md#principled-implementation

The template forwards the typed mantle inputs and reversal to the engine jet kernel, which preserves the velocity at the pulse boundary, brakes under opposing thrust and continues the signed drag coast without rotating the body.

## @evidence contracts/development/implementation.md#efficient-algorithms

The template prepares the kernel once and returns its film-time reader unchanged. It performs no additional time sampling, search or dynamics computation.
