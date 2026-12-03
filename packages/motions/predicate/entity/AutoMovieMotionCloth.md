# src/entity/AutoMovieMotionCloth.ts#AutoMovieMotionCloth

## @evidence contracts/development/common.md#meaningful-documentation

The owner binds an indexed world-space cloth patch to one capsule prop on the film clock. The prop translates and can optionally turn about a fixed world direction through its moving center of mass.

# src/entity/AutoMovieMotionCloth.ts#AutoMovieMotionCloth.ICapsuleExchange

## @evidence contracts/development/common.md#meaningful-documentation

The entry placement, center-of-mass velocity and pin targets are world-space. The cloth's fixed step spaces the authored targets from the film cue. The initial attitude holds unless the caller enables rotation. The release key keeps the supplied attitude and the first step reads the optional angular velocity. Clear translation playback requires a fixed attitude. Clear fixed-axis playback requires a prescribed world axis. Both require certified clearance over every step.

## @evidence contracts/development/design.md#principled-representation

Preparation admits one fixed prop root and one finite positive-mass capsule. The supplied targets cover consecutive steps and name the same nonempty pin set with a free particle remaining. The cloth's own Engine admission checks material and mesh inputs. Preparation refuses clear translation with rotation and clear fixed-axis playback without rotation.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The patch uses the indexed Engine domain and its existing resolved-anchor targets. The radius, length, link placement and mass come from the displayed entity's existing body. The optional rotation adds the axis, its effective inertia and the release angular velocity along it. Playback selects the optional use of prepared translation or fixed-axis motion between poses.

# src/entity/AutoMovieMotionCloth.ts#AutoMovieMotionCloth.IFixedAxisRotation

## @evidence contracts/development/common.md#meaningful-documentation

The world direction is fixed throughout the exchange. The inertia is the effective moment about that axis through the translating center of mass, in kilogram square metres. The signed angular velocity at release is in radians per second and defaults to zero.

## @evidence contracts/development/design.md#principled-representation

Enabling rotation requires a nonzero finite direction and positive finite inertia. Preparation admits the axis and a representable angular displacement over the first fixed step before integrating the exchange. A body with no authored center of mass uses its capsule midpoint.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One scalar gives the rotational response to the axial moment and one optional scalar gives the authored release rate about that same axis. The entity continues to own the center of mass, collider and displayed pose.

# src/entity/AutoMovieMotionCloth.ts#AutoMovieMotionCloth.ICapsuleExchangeSample

## @evidence contracts/development/common.md#meaningful-documentation

Positions and rates are world metres and metres per second in particle order. The prop rate is the result of the completed step's reaction and determines its next placement.

## @evidence contracts/development/design.md#principled-representation

Both particle buffers are copied together from the completed Engine step. The center-of-mass rate includes the linear impulse from that same step. Read-only snapshots keep previous keys intact.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The sample contains the particle data for mesh display and the recorded linear rates. The existing entity plan owns the rigid prop pose.

# src/entity/AutoMovieMotionCloth.ts#AutoMovieMotionCloth.ICapsuleExchangePlan

## @evidence contracts/development/common.md#meaningful-documentation

The endpoint samples hold outside the span. The cloth and prop display the latest completed step by default, and the indices address the world-space particle data. Opt-in playback reads the prop placement between certified keys while the cloth sample holds.

## @evidence contracts/development/design.md#principled-representation

Preparation stores a nonempty ordered set of linked records. Both readers select the same record with the later record owning an exact interior key. Between keys the optional playback advances from that record by its recorded velocity over the corresponding fraction of a solver step. Fixed-axis playback also reads its prepared release rate and uses that fraction to continue the preceding key's angular phase. The entity rate reader returns null.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The only added display data are the cloth mesh's topology and particle samples. The rigid body is already an ordinary entity plan.

# src/entity/AutoMovieMotionCloth.ts#AutoMovieMotionCloth.capsuleExchange

## @evidence contracts/development/common.md#meaningful-documentation

The patch uses the Engine's discrete frictionless capsule projection. Preparation refuses initial particle overlap, overlap with a prescribed pin, invalid geometry or rotation settings, an unrepresentable film schedule or an angular step that overflows at release or after contact. It also refuses a prop linear rate that overflows after contact. Opt-in playback refuses incompatible rotation settings, any projected contact and any step without a separation certificate. Both readers preserve exact boundary states.

## @evidence contracts/development/implementation.md#principled-implementation

The entity's fixed link and shape poses give the offset capsule segment. Each fixed step advances the prop from the previous rates, then uses the cloth projection's opposite normal impulse to update linear velocity by impulse over mass. The first step reads the authored angular velocity about the fixed world axis. Its exact fixed-axis angular displacement is the rate times the duration, reduced modulo a revolution for evaluating orientation. The contact moment shifts from the resolved midpoint to the center of mass by the cross product of their separation and the linear impulse. The component along the world axis changes angular velocity by moment over inertia for the next step. The root pose and capsule segment turn together around the translating center of mass. The closed point-to-segment distance admits touching and rejects overlap where the Engine has no free particle to project.

The capsule is the convex hull of its end spheres. At fixed attitude, every world coordinate of these spheres varies monotonically over a translation, so the rounded outward bounds at both endpoints enclose the sweep. For a turn, a sphere centered at the translating center of mass encloses the capsule because its radius covers the farthest rigid pole and that pole's cap radius. Its bounds widen for binary64 rotation and composition before the final extrema round outward. Each displayed cloth triangle and pin lies inside the bounds of the recorded particles. One strictly separating world axis certifies the span. The projection observer also refuses contact at a solver boundary even when its net impulse cancels. Without contact, the fixed-axis reader evaluates the actual angular displacement for the fraction of the fixed step on the placed film clock, then reduces it modulo a revolution and applies it about the same moving center. This preserves a whole turn between equal stored attitudes. Both film readers select the latest completed step.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation binds the capsule geometry once and advances one transient integration in order. It prepares the first angular displacement once. Rotation enables the spatial-impulse observer, and preparation rebuilds the capsule geometry when the attitude changes. Preparation records a pair of particle buffers and one rigid placement per admitted step, bounded by the Engine's particle and step limits. With opt-in playback it scans the vertices of each completed state once and keeps only the adjacent bounds during preparation. Fixed-axis playback computes the enclosing radius once and records the translating origin and angular phase with each stored key. The film read searches the prepared times and selects a snapshot, with one scaled displacement and, for a fixed-axis turn, one axis-angle evaluation and pivot correction on an admitted interior time.
