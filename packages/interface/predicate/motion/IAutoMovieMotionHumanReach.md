# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.Elbow

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the three kinds of bend: a named preset, a pole the joint bends toward, or a rule that places the elbow for the hand goal.

## @evidence contracts/development/design.md#principled-representation

A closed tagged union of how a middle joint is decided, so a law states a bend once in any of the forms the bend law already owns and a new rule is an additive member.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Five members, each a form the bend law (`AutoMovieMotionHumanBend`) computes.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IStrain

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the rule and its measure: each joint's excursion from the hanging arm, squared over half its range.

## @evidence contracts/development/design.md#principled-representation

The least-strain elbow as a named rule, so a law can ask for it explicitly as well as by leaving the elbow out.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The tag alone.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.ILevel

## @evidence contracts/development/common.md#meaningful-documentation

The comment states where the elbow goes (the circle's place nearest the shoulder's height) and the postures it serves: a salute, a toast, a shading hand.

## @evidence contracts/development/design.md#principled-representation

A level upper arm is a rule of the hand goal, not a place a law computes, so it is a tag the owner resolves for each wrist.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The tag alone.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IForearmLevel

## @evidence contracts/development/common.md#meaningful-documentation

The comment states where the elbow goes (the place nearest the wrist's height, out to the arm's side) and cites the sculling technique it serves.

## @evidence contracts/development/design.md#principled-representation

A level forearm is a rule of the hand goal, resolved by the owner for each wrist, as `ILevel` is.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The tag alone.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IStrokeStage

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its role in the stroke: the stroke, the point that strokes and its default, the count, the window, the event prefix and the amplitude's envelope with its formula.

## @evidence contracts/development/design.md#principled-representation

A stroke joined to its approach and return as one stage of the limb's trajectory, so the reach and the repetition share one course with matched rate at the joins.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The stroke, its point, count, window, events and envelope; the path itself is the repeat owner's.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IStrike

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its unit and frame: the contact speed's drive, the impact share with its measured values, the direction in the goal's target frame, the follow-through in metres, the bend at contact and its default, the wind-up and the three instants.

## @evidence contracts/development/design.md#principled-representation

A strike is a goal met with a boundary velocity (Putnam 1993), so it states the speed's source, the direction and the follow-through, and the share of the peak a measured strike lands at; the wind-up's attitude and bend give the chain's staged channels their starting values.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the limb, the goal, the drive, the impact, the direction, the follow-through, the bend, the wind-up and the instants.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IWindup

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its frame and its default: the end's world rotation from rest, the frame a goal's turn is in, and the middle joint's bend, both the contact's when absent.

## @evidence contracts/development/design.md#principled-representation

The wind-up is where the staged channels start, so only the two quantities the strike stages besides its path are stated.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two optional fields.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.Drive

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the two sources of the contact speed.

## @evidence contracts/development/design.md#principled-representation

A closed union of the speed's source, so a strike states exactly one and the pair cannot be given together or both left out.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two members.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.ISpeed

## @evidence contracts/development/common.md#meaningful-documentation

The field states its unit and that it is positive.

## @evidence contracts/development/design.md#principled-representation

A stated contact speed, metres per second, the boundary velocity's magnitude.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The tag and the speed.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IRelease

## @evidence contracts/development/common.md#meaningful-documentation

The comment states how the speed is read: the released prop's launch velocity's magnitude at the contact instant.

## @evidence contracts/development/design.md#principled-representation

A throw or a pass takes its contact speed from the launch the custody owner records, so the two cannot disagree.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The tag and the prop.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IBoth

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the case it serves, one arm's goal on the other arm, and each field states the side its arm must name.

## @evidence contracts/development/design.md#principled-representation

Both arms in one command, so the owner fits them in the order their goals depend on each other.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two arms.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.ISide

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its role: the goal whose surface is kept and whose side is chosen, and the second the target is read at with its default.

## @evidence contracts/development/design.md#principled-representation

A plan-time reader's input: the goal and the second, from which the owner chooses the less strained hand.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The goal and an optional second.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.Recourse

## @evidence contracts/development/design.md#principled-representation

The recourse rungs are the defaults' own union, so a law's ladder and the default ladder name the same rungs.

## @evidence contracts/development/design.md#minimal-and-owned-surface

An alias of the defaults' union.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IPreset

## @evidence contracts/development/design.md#principled-representation

A named elbow place from the bend law's presets, which every body scales.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The tag and the preset.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IPole

## @evidence contracts/development/design.md#principled-representation

A pole frame read live, its origin the point the middle joint bends toward, as an engine's pole node is.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The tag and the frame target.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.Stage

## @evidence contracts/development/design.md#principled-representation

A closed tagged union of a limb's stages, a goal held, a stroke repeated or a path traced, so one trajectory plans through all of them.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three members.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IGoalStage

## @evidence contracts/development/design.md#principled-representation

A goal reached at an instant and held until another, the instants naming the act's phases.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The tag, the goal and two instants.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.ITraceStage

## @evidence contracts/development/design.md#principled-representation

A path traced in a frame between two instants, with the point that traces and the contact held while tracing.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The tag, the path, its point, its frame, its contact and two instants.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IArm

## @evidence contracts/development/design.md#principled-representation

An arm's stages in clock order with the instants it leaves and returns at, its bend, its recourse ladder, its upright instant, its hand's shape and what it keeps clear of: everything one trajectory needs.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the side, the stages, two instants, the elbow, the recourse, the upright instant, the shape and the kept subjects.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IKeep

## @evidence contracts/development/design.md#principled-representation

What an arm keeps clear of is stated on the arm, because the planner lays it on every goal of the one trajectory. A clearance modifier after the plan could not reach that trajectory. The subjects reuse the clearance subject union without its own-body member, which the planner always clears.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The subjects and an added clearance in metres.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.ILeg

## @evidence contracts/development/design.md#principled-representation

A leg's stages as an arm's are, its knee's bend in place of the elbow, with no recourse or shape.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the side, the stages, two instants and the knee.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IRedirect

## @evidence contracts/development/design.md#principled-representation

A correction to a new target from an instant, added to the ongoing reach on the same clock (Flash and Henis 1991).

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the limb, its side, the target, the instant and an optional time.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IMeasure

## @evidence contracts/development/design.md#principled-representation

A plan-time question: a limb, a target, a second, the effector whose travel is measured and the margin judged.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Six fields, two optional.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IMeasured

## @evidence contracts/development/design.md#principled-representation

A target's distance against the limb's reach within its margin, the slack, and the lean or step that would close it, with the effector's travel for an aimed approach.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Six numbers.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.Policy

## @evidence contracts/development/design.md#principled-representation

The three policies the namespace states for a goal beyond reach, as data.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three literals.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.Limb

## @evidence contracts/development/design.md#principled-representation

The four limbs that reach, named as their channels are.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Four literals.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.ICheck

## @evidence contracts/development/design.md#principled-representation

A limb's reach toward one point: its root, its straight length, the distance and the shortfall.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Four fields.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IFit

## @evidence contracts/development/design.md#principled-representation

A goal made reachable by its policy: the posture, leaned when the policy leaned, and the end point, moved when it clamped.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two fields.