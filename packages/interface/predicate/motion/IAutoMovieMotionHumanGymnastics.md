# src/motion/IAutoMovieMotionHumanGymnastics.ts#IAutoMovieMotionHumanGymnastics.Tumble

## @evidence contracts/development/common.md#meaningful-documentation

The four variants select a cartwheel, round-off, front handspring or handspring vault and supply the contacts and staged postures each one uses.

## @evidence contracts/development/design.md#principled-representation

The tag determines whether the hands and feet arrive separately, release together, or leave the feet for a flight to the vault. The prepared course checks positive spans and an inverted hand-bearing key and delegates reachable contacts to the support fit.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Only the extra cues that distinguish the requested support topology appear on that branch. Contact frames and posture keys reuse the public support vocabulary.

# src/motion/IAutoMovieMotionHumanGymnastics.ts#IAutoMovieMotionHumanGymnastics.ICartwheel

## @evidence contracts/development/common.md#meaningful-documentation

The lead chooses the first palm and the last landing foot. The hand peel and single-foot landing have their own keys.

## @evidence contracts/development/design.md#principled-representation

The two hand windows overlap at the inverted key. The trailing palm leaves at the first sole's arrival and the lead foot then joins. The support command maintains the resulting contacts.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The course derives the opposite side and the support sequence from one lead. The additional beats belong only to the cartwheel.

# src/motion/IAutoMovieMotionHumanGymnastics.ts#IAutoMovieMotionHumanGymnastics.IRoundOff

## @evidence contracts/development/common.md#meaningful-documentation

The lead determines the successive palm contacts and the release opens a flight to the paired sole landing.

## @evidence contracts/development/design.md#principled-representation

The common keys describe the actor's turn. The assigned capture opens both foot contacts at once and the support command admits that flight from the paired palms.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The only additional input is the two-palm release beat. The stance, orientation and landing use the existing keyed posture and support frames.

# src/motion/IAutoMovieMotionHumanGymnastics.ts#IAutoMovieMotionHumanGymnastics.IHandspring

## @evidence contracts/development/common.md#meaningful-documentation

The lead supplies the remaining push into the forward palm plant. Both hands release into flight and both soles receive it.

## @evidence contracts/development/design.md#principled-representation

Paired hand contacts open simultaneously after the lead foot's lunge. The release beat starts the unsupported span and the support planner fits its landing.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The caller defines the beat lengths and shape once. The support course derives both palm and both sole windows.

# src/motion/IAutoMovieMotionHumanGymnastics.ts#IAutoMovieMotionHumanGymnastics.IHandspringVault

## @evidence contracts/development/common.md#meaningful-documentation

The vault takes off from two feet, contacts the raised top with both palms, then releases to the two landing soles.

## @evidence contracts/development/design.md#principled-representation

The two airborne spans share the same fixed contact clock. The author supplies material targets on the top and landing surface, and the support command admits the contacts at the spans' boundaries.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The vault reuses the paired contact course, with the existing kick beat opening its first flight. A vault has no leading hand selection because the palms contact together.

# src/motion/IAutoMovieMotionHumanGymnastics.ts#IAutoMovieMotionHumanGymnastics.IContactCourse

## @evidence contracts/development/common.md#meaningful-documentation

The four declared material frames supply the palms and landing soles. Five common keys mark launch, hand arrival, inversion, the paired landing and recovery.

## @evidence contracts/development/design.md#principled-representation

Every contact specifies a framed point and the outward normal in the frame's +Y. Each course branch supplies a fixed temporal interpretation and the base command fits the named supports.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The representation leaves fixture placement and athlete shape to their authors and gives only the contact and key data needed by the course.

# src/motion/IAutoMovieMotionHumanGymnastics.ts#IAutoMovieMotionHumanGymnastics.IBeat

## @evidence contracts/development/common.md#meaningful-documentation

The duration is measured from the previous cue in action seconds. The body shape is in clinical degrees relative to the entered heading.

## @evidence contracts/development/design.md#principled-representation

The composer checks the interval is positive and fits each authored shape at one specific clock instant.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The course holds the action-specific cue names. Every beat can use the existing keyed posture without a separate pose schema.

# src/motion/IAutoMovieMotionHumanGymnastics.ts#IAutoMovieMotionHumanGymnastics.IBarSwing

## @evidence contracts/development/common.md#meaningful-documentation

The gymnast starts on the named holds and is drawn to the requested side through an authored duration and amplitude. The passive movement then plays the named number of cycles.

## @evidence contracts/development/design.md#principled-representation

The angle is stated in degrees and draw in action seconds. The action checks the positive whole count and the draw duration. The pendulum checks the stationary grip material, angle and entry.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The swing uses the base command's existing holds and derives the cycle time from the athlete's mass and bar. The author supplies no separate speed or cycle period.
