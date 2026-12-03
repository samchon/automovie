# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IWristAttachment

## @evidence contracts/development/common.md#meaningful-documentation

The world wrist and conversion belong to the same displayed pose. A wrist-local rigid displacement becomes a socket-local displacement for playback.

## @evidence contracts/development/design.md#principled-representation

Rigid transforms express the translation and rotation together. The conversion supplies a fresh answer for the requested movement with the prepared origins fixed.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The same binding supplies the wrist fit's origin and the custody reader's conversion. The caller has no separate socket-fit responsibility.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IWristRelease

## @evidence contracts/development/common.md#meaningful-documentation

The landmark is shoulder relative and uses arm lengths. The point is local to the held object. The second chooses the prepared posture and grip, otherwise the entered display supplies them.

## @evidence contracts/development/design.md#principled-representation

The hand and prop identify the moving attach frame. The action time and local point give the command the information to place its release and target the desired material point.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The placement inputs allow a planted throw to use the entry and a striding throw to read its prepared motion at release.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IWristReleaseFrame

## @evidence contracts/development/common.md#meaningful-documentation

The release is the prop's rigid world frame. The material point is in world metres and the forward vector follows the performer's entry heading.

## @evidence contracts/development/design.md#principled-representation

The point comes from the chosen local point and the same frame that carries the prop. The forward vector is the axis for admitting an aim ahead of the wrist.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The fitted reach uses the release, the flight uses its material point and the staged strike reads the forward direction for admission.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.ISelectivePlacement

## @evidence contracts/development/common.md#meaningful-documentation

The placement input identifies the working hand, both loose items and the receiving tabletop and mark. The surrounding action supplies a performer and any anchors or cuts.

## @evidence contracts/development/design.md#principled-representation

Distinct selected and retained roles correspond to the pinch and palm. The custody command admits the grips and the physical destination after reading the performer's entry and the props.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The command reuses the staged shape of the physical props and mark. Naming a staged action or setting up its chain belongs to the caller.
