# src/legged/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.IImprintContact

## @evidence contracts/development/common.md#meaningful-documentation

The stance index selects an ordered legged footfall. The load is in newtons and the outline uses the ground's world XZ grid.

## @evidence contracts/development/design.md#principled-representation

The stance fixes the touchdown and lift-off in film seconds. Preparation admits only distinct stances whose touchdown is inside the movement.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The load and outline are author inputs. The placed movement already supplies the stance, foot and timing.

# src/legged/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.IImprint

## @evidence contracts/development/common.md#meaningful-documentation

The input binds ordered patches to a placed movement and its original ground. Material and ground use the engine's existing material contract.

## @evidence contracts/development/design.md#principled-representation

`move` supplies the successful entity and stance plan. `imprint` checks that each loaded footprint encloses its displayed sole on the supplied ground.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The input reuses the ground and material types of the imprint engine and the entity, timing and support data of legged movement.

# src/legged/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.imprint

## @evidence contracts/development/common.md#meaningful-documentation

The method relates each authored patch to its displayed foot at touchdown. The loaded interval ends at lift-off or the end of movement. The impression persists after release. A later `move` can use the ground bound to a chosen film second, including its lowered heights and unknown normals within the impression.

## @evidence contracts/development/implementation.md#principled-implementation

The displayed effector is read from the placed entity and checked against the original ground and outline. The Engine kernel owns material admission, footprint geometry and displacement.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each selected stance is read by index. Preparation shares the displayed pose between contacts beginning at the same loaded second. Playback reads only the Engine's prepared surface history.
