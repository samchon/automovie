# src/physics/IAutoMovieProjectileFlight.ts#IAutoMovieProjectileFlight

## @evidence contracts/development/common.md#meaningful-documentation

The declaration gives the launch-relative clock, when whole-flight speed bounds are available, prelaunch behavior, fresh sampled state and refusal of times outside a bounded reader.

## @evidence contracts/development/design.md#principled-representation

The engine constructs the reader from a borrowed launch. Its state uses world position and velocity, and its interval returns the actual knots and endpoint states on the same clock. The reader establishes its prepared range when it is constructed.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Air uses `at` for projectile state. The contact search uses `fastest` for its scan step and `interval` for the fixed-plane departure certificate and the finite-span speed bound in prescribed wind. `step` reports the selected numerical step. The engine owns how the reader prepares and stores its trajectory data.
