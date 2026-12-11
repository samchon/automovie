# src/authoring/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.takeGloved

## @evidence contracts/development/common.md#meaningful-documentation

The command intercepts the named earlier launch at one cue through a glove worn on the receiving hand. It preserves the actor's prepared base.

## @evidence contracts/development/implementation.md#principled-implementation

The gloved catch reads the prepared base at reception and fits the existing pocket goal. The capture attaches the ball to the receiving hand after contact, like MoveIt's attached body that stores its frame relative to the link. [MoveIt `AttachedBody`](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/attached_body.cpp)

## @evidence contracts/development/implementation.md#efficient-algorithms

The staged solver reads the flight once for the specified intercept. The existing limb reader samples the fitted reception over the caller's base.
