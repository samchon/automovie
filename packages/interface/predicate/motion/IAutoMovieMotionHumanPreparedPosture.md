# src/motion/IAutoMovieMotionHumanPreparedPosture.ts#IAutoMovieMotionHumanPreparedPosture

## @evidence contracts/development/common.md#meaningful-documentation

The track reads a posture on the action clock and identifies its written channels. Its optional verifier receives the realized film interval and a bone reader after placement. A verifier may request a rigid translation over a half-open film window from the same action or an earlier anchor. An unsupported display supplies no proof.

## @evidence contracts/development/design.md#principled-representation

The posture tag distinguishes a callback-backed writer from prepared curves. The evaluator uses its slot to associate the written pose with its goals. On settlement, the performance resolves the verification readers against the actual actions and certifies rigid translation only for complete direct writers without a changing support or pose layer.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The track supplies the posture readers and optional placement, stop and verification hooks that use them. The verifier reuses the film interval and performer bone contracts. Its optional translation reader gives contact admission the result of the performance's display proof without exposing segments or rebuilding its trajectory.

# src/motion/IAutoMovieMotionHumanPreparedPosture.ts#IAutoMovieMotionHumanPreparedPosture.IRigidTranslation

## @evidence contracts/development/common.md#meaningful-documentation

The certificate covers a half-open film window with one affine or quadratic cell or a consecutive sequence of minimum-jerk cells. A minimum-jerk certificate includes every cell the window touches, including a partial cell at either end.

## @evidence contracts/development/design.md#principled-representation

The settled display admits the certificate over the entire requested window with the root attitude and body joints held fixed. For a sequence, it gives the actual cell boundaries in film seconds and supplies each opening position so Meeting can compare the separation at each join.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Meeting compares the film timing and displacement of these prepared cells. The verifier measures absolute position and material frames from the displayed bones.

# src/motion/IAutoMovieMotionHumanPreparedPosture.ts#IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell

## @evidence contracts/development/common.md#meaningful-documentation

The origin is a film second. The first two displacement terms give world velocity at the origin and half of world acceleration there. A minimum-jerk cell supplies both stop times and its three higher displacement terms.

## @evidence contracts/development/design.md#principled-representation

The two vector terms represent every moving power of an affine or quadratic cell. A directly prepared minimum-jerk cell has zero linear and quadratic terms and represents its changing displacement with the higher powers.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Meeting rebases the low-order coefficients to compare displacement on the film clock. Direct stop cells use the same origin and carry their closing second and higher powers in the minimum-jerk details.

# src/motion/IAutoMovieMotionHumanPreparedPosture.ts#IAutoMovieMotionHumanPreparedPosture.IMinimumJerkTranslation

## @evidence contracts/development/common.md#meaningful-documentation

The end is a film second and the position is the world root at the cell's origin. The coefficient vectors give world displacement in powers three through five of seconds from that origin.

## @evidence contracts/development/design.md#principled-representation

The display verifier supplies these terms for a direct root stop cell with zero linear and quadratic coefficients. The cell ends after its origin and covers a positive span of the hold.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The end and the three terms let Meeting compare the placed stop times and motion between them. The position lets it compare the relative root positions across the actual stop keys.

# src/motion/IAutoMovieMotionHumanPreparedPosture.ts#IAutoMovieMotionHumanPreparedPosture.IPlacement

## @evidence contracts/development/common.md#meaningful-documentation

The installed placement writes the composed pose. A replacement posture reader can leave the installed writer's goals out of the underlying pose.

## @evidence contracts/development/design.md#principled-representation

Placement requires the writer that applies the solved joints. The optional read belongs to that placement and is installed together with the writer during settlement.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Both operations reuse the posture track's existing signatures and leave the original read in use when no replacement is supplied.

# src/motion/IAutoMovieMotionHumanPreparedPosture.ts#IAutoMovieMotionHumanPreparedPosture.IReads

## @evidence contracts/development/common.md#meaningful-documentation

A resolved posture exposes its complete reader and can prepare a demand for selected channels on the same action clock.

## @evidence contracts/development/design.md#principled-representation

A complete read always exists. The optional channel preparation belongs to the same resolved posture, so a stopped action can return the two readers from one solution.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The alias selects exactly the two posture readers and lets their declarations own the argument and result types.
