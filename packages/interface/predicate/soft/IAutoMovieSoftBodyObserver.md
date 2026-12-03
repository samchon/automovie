# src/soft/IAutoMovieSoftBodyObserver.ts#IAutoMovieSoftBodyObserver

## @evidence contracts/development/common.md#meaningful-documentation

The step callback reads positions and velocities in world axes and compliant loads at held particles. The optional capsule callbacks read normal linear impulse and spatial impulse in that order after the step callback.

## @evidence contracts/development/design.md#principled-representation

The engine admits each capsule identity at the boundary before integration. Reaction records use that identity. The spatial impulse adds the moment about the segment midpoint in the completed boundary sample.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The boundary provider can observe linear reaction for translation alone or request spatial reaction when it needs the moment of each contact. The step callback continues to expose trajectory and held loads.

# src/soft/IAutoMovieSoftBodyObserver.ts#IAutoMovieSoftBodyObserver.ICapsuleImpulse

## @evidence contracts/development/common.md#meaningful-documentation

The record names the resolved capsule and the sum of its normal contact impulses over the completed step. Static collider correction and particle friction are outside this sum.

## @evidence contracts/development/design.md#principled-representation

The observer receives one record per capsule that projected a particle. Its impulse opposes the change of particle momentum attributed to that capsule.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Linear impulse is the result needed to update a translating boundary. The provider owns the boundary's mass and motion.

# src/soft/IAutoMovieSoftBodyObserver.ts#IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse

## @evidence contracts/development/common.md#meaningful-documentation

The spatial record pairs linear impulse in newton-seconds with angular impulse in newton-metre-seconds. Both use world axes and sum the capsule's normal contacts during the completed step before particle friction.

## @evidence contracts/development/design.md#principled-representation

The world angular impulse takes the current resolved capsule segment's midpoint as its reference point. Each contribution is the lever from that midpoint to the contact surface crossed with the opposing normal impulse at that same contact.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The spatial callback gives a boundary provider the linear and angular impulse together for its capsule. The provider owns any interpretation of the moment for its particular body and motion.
