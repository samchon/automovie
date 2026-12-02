# src/motion/IAutoMovieSecondaryChain.ts#IAutoMovieSecondaryChain.IJoint

## @evidence contracts/development/common.md#meaningful-documentation

Each entry names an anchor-local rest tip in metres, an undamped frequency in hertz, a dimensionless damping ratio, an extra downward world acceleration in metres per second squared and a tip collision radius in metres.

## @evidence contracts/development/design.md#principled-representation

Secondary preparation walks the ordered tips and checks positive rest length and frequency and nonnegative damping. The caller supplies finite coordinates, acceleration and nonnegative radius. A zero damping ratio is a valid oscillator and removes the wind increment.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The previous tip or root supplies the base. The oscillator reads frequency, damping and gravity, and the geometric projection uses radius only at the tip.

# src/motion/IAutoMovieSecondaryChain.ts#IAutoMovieSecondaryChain.ICollider

## @evidence contracts/development/common.md#meaningful-documentation

The tagged variants supply sphere, capsule or plane geometry in world space. The solver visits colliders in input order on each segment's length sphere.

## @evidence contracts/development/design.md#principled-representation

The projector chooses one geometry from its `type` tag. Valid dimensions, a unit plane normal and room for a segment to escape are caller premises. A later projection can reenter an earlier collider.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The chain borrows the shared sphere, capsule and plane contracts. `QuadrupedTail` supplies a live plane at the tail dock to limit forward swing.

# src/motion/IAutoMovieSecondaryChain.ts#IAutoMovieSecondaryChain.IProps

## @evidence contracts/development/common.md#meaningful-documentation

Root and joint rest tips are anchor-local metres. Callbacks use film seconds. The optional centre defaults to world space, colliders default to empty and wind defaults to no added load. The public default maximum knot spacing is 1/240 second.

## @evidence contracts/development/design.md#principled-representation

Preparation requires a forward interval, positive step and admitted joints. Anchor, centre and collider callbacks must be pure for repeatable reads. The centre is a rigid frame with unit scale. The wind callback returns world metres per second at a carried world tip and is consulted only during preparation for damped joints.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The anchor drives carriage and supplies live placement of the chain. The centre supplies a reference for acceleration and rotation for the stored displacement. The optional airflow and collider readers supply loads and sample-time geometry respectively without expanding the oscillator state.

# src/motion/IAutoMovieSecondaryChain.ts#IAutoMovieSecondaryChain.ISegment

## @evidence contracts/development/common.md#meaningful-documentation

The displayed endpoints are world metres. The world-space quaternion swings the carried segment direction onto the displayed direction and composes before the carried world rotation.

## @evidence contracts/development/design.md#principled-representation

Sampling projects the tip at the carried segment length about its base. The first base is the carried root, and every later base is the preceding displayed tip. The quaternion comes from the shortest arc between carried and displayed offsets.

## @evidence contracts/development/design.md#minimal-and-owned-surface `QuadrupedTail` converts the returned world swing into the hindquarters frame. Human follow uses the segment swings to orient the corresponding bones.

# src/motion/IAutoMovieSecondaryChain.ts#IAutoMovieSecondaryChain.IPose

## @evidence contracts/development/common.md#meaningful-documentation

A pose is the ordered root-to-tip segment list for one film second.

## @evidence contracts/development/design.md#principled-representation

The prepared reader builds the list and feeds each displayed tip forward as the following segment's base. An empty joint list yields an empty pose.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Consumers can place endpoints or apply swings using the same segments. The pose contains only the displayed geometry.

# src/motion/IAutoMovieSecondaryChain.ts#IAutoMovieSecondaryChain.IPrepared

## @evidence contracts/development/common.md#meaningful-documentation

The single time reader samples the displayed chain at a film second and supports repeated and shuffled reads with pure live callbacks.

## @evidence contracts/development/design.md#principled-representation

Preparation fixes the drive intervals and the reader evaluates the relevant interval from its stored state. Before the drive interval the displacement holds the initial equilibrium. After it the response continues under the final gravity load. The displayed pose still reads the live frame and colliders.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The reader exposes a pose by time. `prepareHumanFollowChain` and `QuadrupedTail` hold it through playback, with knot propagation and search owned by the engine.

# src/motion/IAutoMovieSecondaryChain.ts#IAutoMovieSecondaryChain.ISuccess

## @evidence contracts/development/common.md#meaningful-documentation

A true `success` tag provides a prepared chain through `value`.

## @evidence contracts/development/design.md#principled-representation `AutoMovieEngineMotionSecondary.prepare` constructs the reader after its interval, step and rest-joint checks. Its boolean tag narrows the union at the consumer.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Human follow unwraps the reader for playback. Tail preparation unwraps it before creating the pose function.

# src/motion/IAutoMovieSecondaryChain.ts#IAutoMovieSecondaryChain.IFailure

## @evidence contracts/development/common.md#meaningful-documentation

A false `success` tag carries the refusal's explanation for a nonforward interval, nonpositive step, nonpositive frequency, negative damping or zero rest length.

## @evidence contracts/development/design.md#principled-representation

The refusal has only a reason and a false discriminator. This shape represents explicit domain refusals from preparation. Exceptions raised by supplied callbacks propagate.

## @evidence contracts/development/design.md#minimal-and-owned-surface `prepareHumanFollowChain` translates the reason into a parameter refusal in its own vocabulary. `QuadrupedTail` handles failure by returning no prepared follow reader.
