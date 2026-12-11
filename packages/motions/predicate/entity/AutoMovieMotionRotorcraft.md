# src/entity/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.IResult

## @evidence contracts/development/common.md#meaningful-documentation

A rotorcraft result carries the displayed plan or the available attempt with the original findings.

## @evidence contracts/development/design.md#principled-representation

A valid body and a rejected blade binding can yield a playable value independently of admission.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The result uses the ordinary entity pose plan and the shared result contract.

# src/entity/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.IError

## @evidence contracts/development/common.md#meaningful-documentation

Rotorcraft findings distinguish flight limits from model blade-binding limits.

## @evidence contracts/development/design.md#principled-representation

The kernel's cause, input axis and proposed correction remain available on error.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The union combines the two operations that can refuse preparation.

# src/entity/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.IBindingError

## @evidence contracts/development/common.md#meaningful-documentation

A blade binding error identifies the incompatible rotor channel and the actual entry location.

## @evidence contracts/development/design.md#principled-representation

The binding uses the constraint domain because the rig cannot supply the requested rotor motion.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The error specializes the shared constraint fields with the source cause and rotor axis.

# src/entity/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.flight

## @evidence contracts/development/common.md#meaningful-documentation

An inadmissible flight retains its authored entry when the course supplies one.

## @evidence contracts/development/implementation.md#principled-implementation

The original waypoint diagnostic includes the failing key's film second and world position while the held craft remains at the entry.

## @evidence contracts/development/implementation.md#efficient-algorithms

The flight solver runs once. The available root pose is held only on refusal.

# src/entity/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.autorotate

## @evidence contracts/development/common.md#meaningful-documentation

A prepared descent can still play when the rotor connection is refused.

## @evidence contracts/development/implementation.md#principled-implementation

An inadmissible blade keeps its rest position through the real body motion. An inadmissible descent holds the authored entry and identifies the relevant key.

## @evidence contracts/development/implementation.md#efficient-algorithms

The root and blade channels reuse the same prepared descent.
