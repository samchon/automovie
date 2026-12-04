# src/motion/IAutoMovieMotionHumanPerformance.ts#IAutoMovieMotionHumanPerformance.IInput

## @evidence contracts/development/common.md#meaningful-documentation

The performance input names the performers, composition and optional scene data. Group declarations use film seconds and must name at least three performers. Preparation refuses an overlapping group membership or an uncertified contact or clearance.

## @evidence contracts/development/design.md#principled-representation

The group declaration names both endpoints of each contact on the shared performance clock. Performance preparation resolves subject ids against the cast and checks the declared intervals against the placed action spans.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The performance owns groups because it places each participant and publishes the resulting displayed contact windows. The declaration reuses each actor's authored motion and surface regions.

# src/motion/IAutoMovieMotionHumanPerformance.ts#IAutoMovieMotionHumanPerformance.IGroupContacts

## @evidence contracts/development/common.md#meaningful-documentation

Each member holds one placed pose or follows independent unplanted world translation, direct world-axis turns and direct joint curves. Every pitch cell stays within 45 degrees of neutral. A turn can change its world axis once, with neutral orientation and zero rate on both sides of the seam. Multicell pitch and axis-changing turns match orientations and angular rates at their joins and stop where they join held poses. The bounds certify displayed sites and facing normals during each contact and material clearance across all body pairs from the first opening to the last closing. An optional anchor aligns entered sites by horizontal translation.

## @evidence contracts/development/design.md#principled-representation

Each edge names two member surfaces and a film interval. In each rotation cell the quaternion origin and rotation vector share one world axis. Yaw and roll stay at zero pitch. The origin angle, initial rotation-vector value and bounded travel keep each pitch cell on the signed X branch. At an axis change, preparation evaluates both placed quaternions and polynomial derivatives at the seam. Each quaternion has a zero vector part and each derivative is zero. Contact preparation splits the swept proof at the film keys. It reads displayed poses and colliders at the boundaries and uses each polynomial's derivative and the rig levers to bound intervening material travel. Both participants display the contact on their timelines.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One group gives the cast and edges once. An anchor is optional so independently authored paths can keep their placement. Clearance uses the same displayed colliders the performance already prepares.
