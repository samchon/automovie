# src/motion/IAutoMovieMotionHumanBaseball.ts#IAutoMovieMotionHumanBaseball.IParams

## @evidence contracts/development/common.md#meaningful-documentation

The baseball setup selects the fielder's crouch or the batting address and gives the duration of the held position. Catching takes a glove target in the entered pelvis frame. Batting uses authored foot and hand positions or a held bat and supporting site.

## @evidence contracts/development/design.md#principled-representation

Fielding uses the existing measured depth and pitch references. The choice of batting stance takes `IAddress`, which binds each sole in its declared frame and supplies either a pair of rehearsal grips or a prop pose with its supporting site. The baseball composer requires the relevant target, the sporting address composer admits the matching bat and address, and custody fits the two grips on the held implement.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The addressed stance shares the same measured or authored setup and tool path contract as the racket and golf setups. Baseball selects its own prop and delegates the balance and grasp to the shared address composer.
