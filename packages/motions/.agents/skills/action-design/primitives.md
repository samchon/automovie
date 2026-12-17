# Write a primitive

A primitive returns data that states one outcome several actions need. Read [what it may hold](principle.md) first.

## Write the declaration

1. State the outcome as goals and contacts, without naming an action that uses it.
2. Look for a primitive that already states it. If one does with another target, side or instant, use that one.
3. Choose the form by the moved subject.
4. Accept as parameters the moving side or surface, the target, the instants and every choice the outcome leaves to the author. Accept a target as a reference to a site, body part or prop.
5. Declare each part of the outcome under [Declare each part](#declare-each-part).
6. Return the declaration.

| Moved subject | Form to return | Types in `@automovie/interface` |
| --- | --- | --- |
| A person | One human operation, bound on the clock of the template that uses it | `IAutoMovieMotionHumanOperand` |
| Any other entity | A definition of commands, which other definitions can call | `IAutoMovieMotionDefinition`, `IAutoMovieMotionCommand`, `IAutoMovieMotionLaw` |

Build from the operations these types list. When no combination of them states the outcome, treat it as a [missing capability](principle.md#when-a-capability-is-missing). In this package, [add an operation](../compiler/declarations.md#add-an-operation).

Write a definition as plain data. The [factory](../../../src/primitives/compiler/AutoMovieMotionFactory.ts) names the inputs and results of a definition that only applies laws.

## Declare each part

| Part | Declare | Leave to the compiler |
| --- | --- | --- |
| Goal | The moving surface and the target it meets | The pose, the joint angles and the target's position |
| Contact | The surfaces that meet, the kind of contact, its support and the instants it holds between | Where the posed surfaces touch |
| Constraint | The tolerance and what to stay clear of | Whether the motion satisfies it |
| Freedom | The turns and slides the contact allows, and which parts of the body may help | The value each one takes |
| Clock | Named instants, or a duration given as a movement to time | The seconds |
| Effect | The events, and the prop that changes hands | Their order among other effects |

Leave open every choice the outcome does not fix. A value you fix can exclude the only feasible motion.

Refer to instants of a human operation by the names its template gives them.

## Place the files

In this package:

- Put the public function in a namespace under `src/primitives/`, grouped by the moved subject.
- Put its parameter types in `@automovie/interface`.
- Put the private function that builds the declaration, and the action's data, under `src/internal/`.

In a production, keep the function, its types and its data in the production's source.

Then check that the primitive [exposes its work](../verification/plans.md#expose-the-work).
