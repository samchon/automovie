# src/authoring/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareWristAttachment

## @evidence contracts/development/common.md#meaningful-documentation

The supplied pose provides the wrist bone and the grip socket. The result maps a rigid displacement around the wrist origin into the coordinates that the custody reader applies at the socket.

## @evidence contracts/development/implementation.md#principled-implementation

To map a wrist-space displacement to the grip socket, compose the inverse wrist-to-socket frame before the displacement and the original wrist-to-socket frame after it. This preserves the world path of every material point when the two origins differ.

## @evidence contracts/development/implementation.md#efficient-algorithms

The body supplies the two requested bone slots once. A pose provides their displayed frames and fixes the conversion. Repeated in-hand samples apply only their current displacement and those fixed transforms.

# src/authoring/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.preparePalmGrip

## @evidence contracts/development/common.md#meaningful-documentation

The named grip site and entered palm supply a fixed relative orientation. Apply it to each future palm orientation to keep the grip aligned with that palm.

## @evidence contracts/development/implementation.md#principled-implementation

The palm uses the normalized surface basis from its forward and normal. Expressing the grip rotation in those axes and multiplying by the next palm orientation preserves their relation.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation reads the entered hand and grip once. Each authored palm key needs one quaternion composition.

# src/authoring/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.wristLaunchDirection

## @evidence contracts/development/common.md#meaningful-documentation

The world target must be ahead of the nominal release at the supplied positive speed in metres per second. The returned direction is in the release frame's axes and can steer a strike before the displayed release is fitted.

## @evidence contracts/development/implementation.md#principled-implementation

The forward projection admits a target ahead. The direct ballistic solution supplies the direction from the nominal centre. Its unit vector is rotated into the frame the strike uses. The actual launch is solved separately from its later displayed release.

## @evidence contracts/development/implementation.md#efficient-algorithms

One nominal solution supplies the strike direction. Repeated reads of the prepared arm do not solve the nominal launch again.

# src/authoring/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.rigidSphere

## @evidence contracts/development/common.md#meaningful-documentation

An available shape is the single collider of a rigid portable prop. Naming a centre site additionally requires that site at the collider centre and a drag-free prop.

## @evidence contracts/development/implementation.md#principled-implementation

The portability check accepts one spherical collider on a movable prop. The optional comparison uses prop-local coordinates on both sides and keeps the exact centring condition for the pass.

## @evidence contracts/development/implementation.md#efficient-algorithms

The sphere check is constant work. The affordances are searched once only when a named centre is required.

# src/authoring/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.wristRelease

## @evidence contracts/development/common.md#meaningful-documentation

The landmark uses arm lengths in the actor's entry heading. The release preserves the prop's attitude and translates it with the wrist. A supplied action second reads the posture and custody beneath the release.

## @evidence contracts/development/implementation.md#principled-implementation

Translating the prop's frame by the displacement from the displayed wrist to the landmark preserves the entered grip. The returned centre applies that rigid frame to the supplied local material point.

## @evidence contracts/development/implementation.md#efficient-algorithms

The entered path resolves a pair of bones once. The placed path binds a single underlying posture reader and resolves the shoulder, hand and prop at the requested second.

# src/authoring/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareElevationAim

## @evidence contracts/development/common.md#meaningful-documentation

The elevation is in degrees above horizontal, and the reader takes world positions in metres. It returns a velocity in metres per second under standard gravity or no answer when the target is on or above that release line or has no horizontal separation.

## @evidence contracts/development/implementation.md#principled-implementation

The original throw range equation solves horizontal travel and vertical rise for speed at a prescribed elevation. The range guard and the check above the release line preserve its admitted domain.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation binds the trigonometric terms once per elevation. A target read uses the relative point and one square root, with no trajectory search.

# src/authoring/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareSelectivePlacement

## @evidence contracts/development/common.md#meaningful-documentation

The working hand acquires both named loose items and keeps one in its palm while placing and releasing the other. The returned base publishes the grip and mount windows and the action clock uses seconds.

## @evidence contracts/development/implementation.md#principled-implementation

The plan transitions from the retained item's pinch to the palm grip, then from the selected item's pinch to tabletop support. The displayed checks require opposed contact, separation and material clearance. Custody receives the translated grip in its socket frame, so it displays the shift the wrist fit checked.

## @evidence contracts/development/implementation.md#efficient-algorithms

The command screens the box turns and fits the selected posture paths before sampling. The in-hand displacement stores the fixed attachment conversion and consumes only the grip progress during replay.
