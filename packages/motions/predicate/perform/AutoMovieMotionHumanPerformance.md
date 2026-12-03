# src/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.simulate

## @evidence contracts/development/common.md#meaningful-documentation

The bake takes a film window and simulation mode, then returns a performance whose displayed bones and poses include the baked window. A mode that can replace an actor in a certified group contact or a translating cuff receiver refuses before the solver starts.

## @evidence contracts/development/implementation.md#principled-implementation

The simulation checks the requested actors and film interval against the group span and the translating cuff phase. Kinematic playback preserves the prepared trajectories. An overlapping physical bake could displace a certified contact or the ankle frame that moves the cuff pins, so it refuses.

## @evidence contracts/development/implementation.md#efficient-algorithms

The performance prepares the simulation once on the solver's fixed clock and adds the resulting window to its existing readings. Subsequent pose and bone readers use the baked window without running a solver.

# src/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.site

## @evidence contracts/development/common.md#meaningful-documentation

The reader places an authored site or a staged contact offset on the prop at a film second. Its return is in world metres and an unresolved point refuses.

## @evidence contracts/development/implementation.md#principled-implementation

An explicitly authored point or affordance keeps precedence, including a name that resembles a generated offset. A prepared hang window can publish a canonical offset from a named site. The same codec that names the hold reads that offset and composes it with the real site's position and rotation. The axes field controls whether the translation turns with the site. The base site must resolve through the ordinary reader.

## @evidence contracts/development/implementation.md#efficient-algorithms

The site reader parses the requested name and prepares the applicable prop and site readers once. Each successful authored read returns its established frame. An offset read evaluates its underlying site's frame and composes the fixed transform without preparing motion again.
