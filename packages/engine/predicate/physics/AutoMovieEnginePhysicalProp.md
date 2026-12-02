# src/physics/AutoMovieEnginePhysicalProp.ts#AutoMovieEnginePhysicalProp.ISlide

## @evidence contracts/development/common.md#meaningful-documentation

The fields place an authored frame and its world velocity on an upward support plane at a film second. The read window gives a second after release.

## @evidence contracts/development/design.md#principled-representation

The frame retains its height offset and rotation while its translation follows the plane. `slide` admits the forward interval, nonnegative friction, upward support and tangential velocity before preparing the motion.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The slide uses the shared prop surface and rigid frame. Friction and the normal determine the velocity change. The window supplies the velocity admission bound and the endpoint for motion that continues.

# src/physics/AutoMovieEnginePhysicalProp.ts#AutoMovieEnginePhysicalProp.ISlidePlan

## @evidence contracts/development/common.md#meaningful-documentation

The plan identifies permanent rest on the film clock. `Infinity` marks the absence of a permanent stop.

## @evidence contracts/development/design.md#principled-representation

Both `rest` and `end` use film seconds. `slide` sets both to the same second when motion ends in rest and adds one matching `rest` instant. A continuing slide leaves `rest` infinite and ends at the requested read horizon.

## @evidence contracts/development/design.md#minimal-and-owned-surface

`IAutoMovieEngineMotionPlan` supplies the frame reader and witnesses. The additional `rest` second distinguishes physical rest from a read window that ends while the prop is moving.

# src/physics/AutoMovieEnginePhysicalProp.ts#AutoMovieEnginePhysicalProp.RefusalKind

## @evidence contracts/development/common.md#meaningful-documentation

The kind names the failed physical or clock condition. The returned refusal identifies the input axis and its remedy.

## @evidence contracts/development/design.md#principled-representation

`slide` distinguishes a non-forward window, invalid surface and departing velocity. Each failure carries the measured input and its axis.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The prop namespace owns refusal kinds, and `IAutoMovieEngineRefusal` owns the shared measured value, axis and remedy.

# src/physics/AutoMovieEnginePhysicalProp.ts#AutoMovieEnginePhysicalProp.slide

## @evidence contracts/development/common.md#meaningful-documentation

The declaration explains the film window, the fixed attitude, the stop and continuing branches, the rate holds, and the failed conditions. The cited inclined-plane equations give the force and rest time.

## @evidence contracts/development/implementation.md#principled-implementation

The plane normal separates the gravity and velocity components. Coulomb friction opposes tangential velocity with magnitude equal to the coefficient times normal acceleration. Straight motion has constant acceleration until velocity reaches zero. At zero speed, friction holds when it can balance downhill pull and a second parabola accounts for a reversal otherwise. The transverse stop follows Aghamohammadi and Aghamohammadi, arXiv:1106.2247v1, equations (1) and (20). The fixed-step integration approximates transverse positions up to the analytic stop or continuing read horizon. Integration uses elapsed seconds, so film-clock rounding affects the published instant and preserves the elapsed interval. The 1 mm film refinement bounds admissible off-plane displacement over the requested interval.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation projects the input velocity and gravity, chooses the branch, solves its clock and records the final position. Straight preparation and sampling take constant work. Transverse preparation and storage grow with the fixed-step count in the moving interval. Interior sampling locates one retained step and interpolates its six states. Endpoints copy the captured positions. No read writes to the plan or its inputs.
