# src/motion/IAutoMovieMotionHumanBaseball.ts#IAutoMovieMotionHumanBaseball.IParams

## @evidence contracts/development/common.md#meaningful-documentation

The baseball setup selects the fielder's crouch or the batting address and gives the duration of the held position. Catching takes a glove target in the entered pelvis frame. Fielding can address a live ground ball. Batting uses authored foot and hand positions or a held bat and supporting site.

## @evidence contracts/development/design.md#principled-representation

Fielding uses the existing measured depth and pitch references. The choice of batting stance takes `IAddress`, which binds each sole in its declared frame and supplies either a pair of rehearsal grips or a prop pose with its supporting site. The baseball composer requires the relevant target, the sporting address composer admits the matching bat and address, and custody fits the two grips on the held implement.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The addressed stance shares the same measured or authored setup and tool path contract as the racket and golf setups. Baseball selects its own prop and delegates the balance and grasp to the shared address composer.

# src/motion/IAutoMovieMotionHumanBaseball.ts#IAutoMovieMotionHumanBaseball.IGrounder

## @evidence contracts/development/common.md#meaningful-documentation

The optional request names the moving ball and the action that sent it. A stated glove receives the ball at its worn pocket. The fielder takes the ball at the prepared crouch's `ready` event.

## @evidence contracts/development/design.md#principled-representation

The fitted crouch supplies the receiving body. The interception uses the source playing's launch and fits the non-throwing hand at the contact cue, accounting for the glove's worn offset when given.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The existing throw, reach and grip contracts own capture placement and ball custody. The scene supplies the ball and its launch anchor.
