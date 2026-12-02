# src/motion/IAutoMovieCrowdAgent.ts#IAutoMovieCrowdAgent

## @evidence contracts/development/common.md#meaningful-documentation

A planar disc starts at a world point and follows a point or waypoint path in world XZ metres. Radius is in metres, speed in metres per second and release time in film seconds. Omitted maximum speed is 1.3 times the original desired speed and omitted herding is zero.

## @evidence contracts/development/design.md#principled-representation `steer` checks positive radius and desired speed, and `planAgent` turns the goal into a nonempty ordered list. Finite coordinates, maximum at least the desired speed and herding in [0, 1] remain caller premises.

## @evidence contracts/development/design.md#minimal-and-owned-surface `HumanCrowd` supplies shoulder breadth as a radius, a requested route and a delayed start for each leader. The engine reads only disc and path data, so the same pass also steers other planar agents.

# src/motion/IAutoMovieCrowdAgent.ts#IAutoMovieCrowdAgent.IObstaclePlacement

## @evidence contracts/development/common.md#meaningful-documentation

The placement is a world translation in metres and yaw in degrees from world +Z toward +X. Only the planar coordinates contribute to steering.

## @evidence contracts/development/design.md#principled-representation `prepareFootprint` rotates the obstacle-local convex corners by the yaw and translates them. `prepareVelocity` takes a centred difference of the translation at plus and minus 0.0005 second.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One placement callback supplies the live footprint and translation used in relative velocity. The integrator requests these values together during planning.

# src/motion/IAutoMovieCrowdAgent.ts#IAutoMovieCrowdAgent.ITrajectorySample

## @evidence contracts/development/common.md#meaningful-documentation

One read returns fresh world position in metres and velocity in metres per second, both with y equal to zero. Velocity is the force-integrated planar state and can differ from the derivative of position under the avoidance projection.

## @evidence contracts/development/design.md#principled-representation `prepareAt` projects the four stored state components for one agent into two caller-owned vectors.

## @evidence contracts/development/design.md#minimal-and-owned-surface `HumanCrowd` uses position for formation keys. The contact-force test observes the velocity channel to distinguish normal acceleration and slip damping.

# src/motion/IAutoMovieCrowdAgent.ts#IAutoMovieCrowdAgent.IContactOther

## @evidence contracts/development/common.md#meaningful-documentation

The `kind` tag distinguishes an agent index from an obstacle index.

## @evidence contracts/development/design.md#principled-representation `steerCrowdContacts` emits the tag for the corresponding plan input list. Agent-pair records put the lower input agent index in `agent`.

## @evidence contracts/development/design.md#minimal-and-owned-surface `HumanCrowd` uses the tag to resolve the subject in its leader or obstacle list without retaining either source object in the contact.

# src/motion/IAutoMovieCrowdAgent.ts#IAutoMovieCrowdAgent.IObstacle

## @evidence contracts/development/common.md#meaningful-documentation

A static obstacle supplies ordered convex corners in world XZ metres. A moving one supplies them in local XZ metres with x left and z ahead and gives a pure placement callback by film second.

## @evidence contracts/development/design.md#principled-representation

Static footprints are prepared once. Moving footprints are placed at each rate or diagnostic time. The callback must also cover the 0.0005-second translation stencil on both sides of rate times. Exceptions propagate during planning.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The footprint and placement support both anticipation and signed-distance diagnostics. The trajectory readers then use the retained integration data without calling the obstacle source.

# src/motion/IAutoMovieCrowdAgent.ts#IAutoMovieCrowdAgent.ITrajectory

## @evidence contracts/development/common.md#meaningful-documentation

The reader gives the agent's world position and velocity by film second and holds the endpoint state outside the pass. Arrival is the first knot within the agent radius of its last goal, or `null`.

## @evidence contracts/development/design.md#principled-representation

The pass integrates the shared state once and fixes this agent's slot. Arrival is computed independently of the read order. The integrator supplies the held endpoint and Hermite interior states.

## @evidence contracts/development/design.md#minimal-and-owned-surface `HumanCrowd` reads the position at formation times and forwards arrival. Each held reader shares the prepared crowd states with sibling readers.

# src/motion/IAutoMovieCrowdAgent.ts#IAutoMovieCrowdAgent.IContact

## @evidence contracts/development/common.md#meaningful-documentation

A confirmed overlap identifies the first input agent, the tagged other input, the onset knot in film seconds and its penetration depth in metres.

## @evidence contracts/development/design.md#principled-representation

The diagnostic checks consecutive knots for depth greater than 1e-9 metres and emits once per sustained overlap episode. The timestamp is the first qualifying knot, with no time-of-impact interpolation.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The engine reports a compact diagnostic for both disc pairs and obstacle footprints. `HumanCrowd` turns it into a participant refusal with an overlap time and depth.
