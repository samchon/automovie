# src/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.aSkip

## @evidence contracts/development/common.md#meaningful-documentation

The actor drives one knee, plants on the opposite foot, flies and lands on the same support before alternating sides. The action owns its first knee and the authored shape and seconds.

## @evidence contracts/development/implementation.md#principled-implementation

The high skip provides the knee drive, opposed arms and same-foot landing. This in-place staging supplies its own pose angles and phase seconds. The existing keyed support command fits both ends of the hop to the same ground station. [NSCA Basics of Strength and Conditioning Manual, page 69](https://www.academia.edu/35613748/The_National_Strength_and_Conditioning_Associations_NSCA_BASICS_OF_STRENGTH_AND_CONDITIONING_MANUAL)

## @evidence contracts/development/implementation.md#efficient-algorithms

The phases and stance targets are prepared once. The support sampler evaluates its keyed contact poses and gravity arc.

# src/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.jumpRope

## @evidence contracts/development/common.md#meaningful-documentation

Both hands take actual model grips. The authored cadence and flight place the underside cue halfway through each simultaneous-foot hop.

## @evidence contracts/development/implementation.md#principled-implementation

Silva and Pellegrini measured the interval from takeoff to the rope's passage under both feet. The staged turn places that crossing at the midpoint of the authored flight. The modeled crown and its diametrically opposite point supply the vertical admission, with both grips on the crank axis. [Silva and Pellegrini, rope-skipping kinematics](https://periodicos.ufsc.br/index.php/rbcdh/article/download/1980-0037.2009v11n4p379/10901)

## @evidence contracts/development/implementation.md#efficient-algorithms

The method binds material frames at entry, sends one curve to the model joint and samples the prepared support through the cycle.

# src/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.rowing

## @evidence contracts/development/common.md#meaningful-documentation

The stationary ergometer has independent linear seat and handle travel. Both feet and grips use named sites, and the clock provides catch, legs, finish, hands away and return.

## @evidence contracts/development/implementation.md#principled-implementation

Concept2's technique starts the drive with the legs and starts recovery by extending the arms. The authored seat and handle travel uses those landmarks, and the seated ride fits the body to the moving grips. Each native slider translates along one axis with a finite travel range, the joint model compared with Box2D. [Concept2 rowing technique](https://www.concept2.com/training/rowing-technique), [Box2D prismatic joint](https://box2d.org/documentation/group__prismatic__joint.html)

## @evidence contracts/development/implementation.md#efficient-algorithms

The authored travel curves also supply the rider's prepared material reader, so the machine and its rider share one event clock.

# src/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.cycling

## @evidence contracts/development/common.md#meaningful-documentation

A seated rider takes both grips and pedal sites before the authored crank turns. Period and ready times are seconds.

## @evidence contracts/development/implementation.md#principled-implementation

Park et al. couple the feet to the crank with 100,000 N/m `PointToPointSpring` elements in their final OpenSim model. They report a rigid `PointConstraint` in their pilot work. AutoMovie uses that foot-to-crank relationship as a modeling reference and follows each actual pedal kinematically with the seated rider. The archetype supplies the two pedal sites and their common crank. [OpenSim pedaling study](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0264346), [published OpenSim model](https://github.com/sangsoopark1739/pedaling_DC_OpenSim/blob/6c5e5d582738274545b612aa5ea5e238f95709a1/MatlabCode/Model/Pedaling_Model.osim#L2447-L2486)

## @evidence contracts/development/implementation.md#efficient-algorithms

One shared scalar curve sets the articulation during placement and playback. The existing ride prepares the other required contacts.
