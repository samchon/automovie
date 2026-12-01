# src/entity/IAutoMovieEffector.ts#IAutoMovieEffector

## @evidence contracts/development/common.md#meaningful-documentation

An effector names the link and link-local frame that touches the world. The frame's positive Y points out of its contact surface. The root-to-tip chain names the joints an inverse kinematics solve may use. A level-ground gait can read an optional swing fold on a lifted foot.

## @evidence contracts/development/design.md#principled-representation

The contact frame and chain reuse the rig's link identifiers, and the entity reader admits those identifiers and the chain's hierarchy. The legged plan checks the fold annotation against the chain before preparing any swing poses.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The effector already owns the foot's contact frame and chain. Its optional annotation carries the rig's fold geometry into the legged plan. The gait table supplies the size of the fold in degrees.

# src/entity/IAutoMovieEffector.ts#IAutoMovieEffector.ISwingFold

## @evidence contracts/development/common.md#meaningful-documentation

The fold names the next-to-last link of a four- or five-joint unlocked spherical chain. Its sign selects positive or negative local flexion. The nonzero lateral vector lives in the frame carrying the upper of the two preceding joints and provides the basis for the prepared bend plane.

## @evidence contracts/development/design.md#principled-representation

The swing annotation binds a rig link, a flexion sign and a lateral reference together. The legged plan checks the link's position in the chain, the chain's free joint limits, its segment lengths and the lateral direction. A plan samples its prepared reach against the sole's original world position and rotation.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The quadruped entity publishes this metadata for each stock carpus and hock. The level-ground legged plan uses it to guide the existing gait table's fold while retaining the footfall plan's contacts and event times.
