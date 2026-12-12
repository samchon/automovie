# src/skeleton/IAutoMovieHelperDriver.ts#IAutoMovieHelperDriver

## @evidence contracts/development/common.md#meaningful-documentation

Each driver reads one rest-relative rotation. Clinical angles form that rotation before the driver measures the full arc, swing or twist. A supplied split axis is a direction in the bone's rest-local frame. Its length and sign do not affect the split. Omitting it selects the clinical twist axis. Kernel width is in degrees. The weights are clamped, normalized according to the declared policy and dropped at or below the threshold. No sampled pose feeds the next evaluation.

## @evidence contracts/development/design.md#principled-representation

Engine's validateHelperDrivers checks the source, helper references, examples, radius and threshold. Only a component measurement can carry a separate split direction. Engine rejects the zero direction. Checking each example's composed rotation after the same reduction as the query catches a singular basis when different clinical angles give the same swing. The solver rejects a matrix without independent pivots. At a half turn about a perpendicular axis the twist is indeterminate. Engine assigns the identity twist and retains the full swing.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The clinical frame determines the physical motion of a joint. A driver may need a different axis to measure that motion, so the split direction belongs to the driver. The Engine factors the example matrix once per prepared reader. Neither its inverse nor the transient weights belong in the skeleton. Helper poses carry only the example responses. Both the CPU placement and rendering read the resolved helper transforms.
