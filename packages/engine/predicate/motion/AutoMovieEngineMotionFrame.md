# src/motion/AutoMovieEngineMotionFrame.ts#AutoMovieEngineMotionFrame.IReader

## @evidence contracts/development/common.md#meaningful-documentation

The entity reader keeps its film-second clock. Root, prepared frame readers and prepared rate readers can also receive an input from the timed call.

## @evidence contracts/development/design.md#principled-representation

The caller chooses one input type for its evaluation. Each timed call can supply that input to the frame or rate reader. Existing time-only readers satisfy the same contract by using the film second alone.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The extension applies to the entity methods the frame evaluator uses. Other entity methods keep the entity reader's contract.

# src/motion/AutoMovieEngineMotionFrame.ts#AutoMovieEngineMotionFrame.IScope

## @evidence contracts/development/common.md#meaningful-documentation

The scope resolves the same entity ids as the performance scope and supplies readers with a common type for the timed input.

## @evidence contracts/development/design.md#principled-representation

The acting entity and lookup contract come from the performance scope. Lookup returns a reader that can use the timed input selected by the caller.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The scope refines the reader type. It introduces no additional provider lookup or frame representation.

# src/motion/AutoMovieEngineMotionFrame.ts#AutoMovieEngineMotionFrame.prepareTransform

## @evidence contracts/development/common.md#meaningful-documentation

The declaration states the shape and value stages, the film-second clock, world frame units, deferred entity lookup and the optional input passed to each timed leaf.

## @evidence contracts/development/implementation.md#principled-implementation

The frame tree composes the transforms of its children in their declared axes. Entity leaves use the requested film second and that call's input. An omitted entity uses the scope actor. A lookup or leaf preparation failure is raised when the timed read first reaches it.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation walks the shape once. Binding a set of values prepares its compositions, and each timed read visits the needed leaves and composes their frames. A leaf retains one successfully bound provider so delayed resolution can be retried after failure. The timed input and sampled transforms belong to the call.

# src/motion/AutoMovieEngineMotionFrame.ts#AutoMovieEngineMotionFrame.prepareSample

## @evidence contracts/development/common.md#meaningful-documentation

The declaration explains the fixed and time-dependent forms of target values, which derivatives can be carried analytically, the central difference step, and how the provider receives its time and input. The stencil uses the same fixed step as trajectory integration, sourced from a dependency-free internal module.

## @evidence contracts/development/implementation.md#principled-implementation

Fixed values use an analytic sample where the frame tree can carry every derivative. A live provider can change any value of its shape, so each stencil frame uses the provider at its own second. Center values are read first to preserve refusal precedence. Central position differences yield the linear rates and the shortest relative rotation over the stencil span yields angular velocity.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation binds the frame shape and stencil scale factors. Fixed values prepare the transform once and read one analytic sample when available. The live path resolves values once at each of three seconds, reusing the prepared shape and its bound leaves. Each sample retains its center transform as the result and leaves the input with the caller.
