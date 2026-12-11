# src/motion/IAutoMovieMotionHumanRacket.ts#IAutoMovieMotionHumanRacket.IAddress

## @evidence contracts/development/common.md#meaningful-documentation

The address combines the actor's measured or authored setup with the branch that determines the hand sites.

## @evidence contracts/development/design.md#principled-representation

The address supplies the shared foot placement, clock and balance with either two rehearsal grips or a held implement pose and support grip. The composer checks that branch against the prop named by the action.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The same address drives ready position, golf address and batting stance. Each consumer chooses its own implement and supplies actor-specific targets.

# src/motion/IAutoMovieMotionHumanRacket.ts#IAutoMovieMotionHumanRacket.IStance

## @evidence contracts/development/common.md#meaningful-documentation

The stance names full sole targets, the action seconds of the placements and recovery, and an optional pitch in degrees.

## @evidence contracts/development/design.md#principled-representation

The composer requires two ordered footfall seconds and positive recovery. Footwork fits the declared sole frames and the trunk command admits the lean.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Foot frames are the same targets the footwork command uses. The three setups share the clock and lean inputs and leave the choice of hand targets to their address branch.

# src/motion/IAutoMovieMotionHumanRacket.ts#IAutoMovieMotionHumanRacket.IRehearsedAddress

## @evidence contracts/development/common.md#meaningful-documentation

Both authored grip frames accompany a rehearsal without an implement.

## @evidence contracts/development/design.md#principled-representation

Both hand targets are required and a tool pose is excluded. The composer checks the absence of a named implement before reaching.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The composer feeds each hand directly into its own reach command and obtains the hand shape there.

# src/motion/IAutoMovieMotionHumanRacket.ts#IAutoMovieMotionHumanRacket.IHeldAddress

## @evidence contracts/development/common.md#meaningful-documentation

Both grasps follow one held implement.

## @evidence contracts/development/design.md#principled-representation

The branch requires the implement path setup and excludes independent hand targets. The composer checks entry custody before the path is prepared.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Custody owns the implement and supporting grip. The address branch only supplies its inputs.

# src/motion/IAutoMovieMotionHumanRacket.ts#IAutoMovieMotionHumanRacket.IHandTargets

## @evidence contracts/development/common.md#meaningful-documentation

Each side names a full goal frame for its fist grip.

## @evidence contracts/development/design.md#principled-representation

Both sides are given as ordinary frame targets. The reach command resolves the frame and admits the grip pose on the displayed stance.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The left and right targets describe a contact for each reach without introducing a second frame vocabulary.

# src/motion/IAutoMovieMotionHumanRacket.ts#IAutoMovieMotionHumanRacket.IToolAddress

## @evidence contracts/development/common.md#meaningful-documentation

One reference frame holds the settled tool pose and any excursion. The author names the supporting site and its allowed contact movement.

## @evidence contracts/development/design.md#principled-representation

The two hands share one implement trajectory. Custody checks the grasps and solves the actor's movement to the author-specified pose.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The member values feed the custody command directly. The action supplies the name of the implement separately so the same setup format serves several sports.

# src/motion/IAutoMovieMotionHumanRacket.ts#IAutoMovieMotionHumanRacket.IWaggle

## @evidence contracts/development/common.md#meaningful-documentation

One full transform specifies the far end of each of two out-and-back movements. Its timing is the duration of one leg in action seconds.

## @evidence contracts/development/design.md#principled-representation

The excursion shares the reference frame of the tool's settled pose. The setup requires a positive leg duration before preparing the tool path.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The consumer reuses the stated excursion from the settled pose twice. It derives the return and gives a single path to custody.

# src/motion/IAutoMovieMotionHumanRacket.ts#IAutoMovieMotionHumanRacket.ISplitStep

## @evidence contracts/development/common.md#meaningful-documentation

The split step takes the landing sole frames and author-timed gather, launch, flight, absorption and recovery postures.

## @evidence contracts/development/design.md#principled-representation

The timed posture keys share one action clock. Both feet release into its airborne interval and open their new bearing windows together. The support primitive admits the two stance widths and the physical switch between them.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The course reuses the public sole frames and keyed posture schema. The support primitive derives the ballistic path from the authored flight and fitted contacts.
