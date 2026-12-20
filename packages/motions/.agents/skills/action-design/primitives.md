# Write a primitive

A primitive returns data that states one outcome several actions need.

## Write the declaration

1. State the outcome as goals and contacts, without naming an action that uses it.
2. Look for a primitive that already states it. If one does with another target, side or instant, use that one.
3. Choose the operation or command in the public authoring types that states the outcome for the moved subject.
4. Accept as parameters the moving side or surface, the target, the instants and every choice the outcome leaves to the author. Accept a target as a reference to a site, body part or prop.
5. Declare each [part of the outcome](#declare-each-part).
6. Return the declaration.
7. Check that the primitive [exposes its work](../verification/plans.md#expose-the-work).

When no combination expresses the outcome, follow the [missing capability rule](principle.md#when-a-capability-is-missing) and [extend the owning compiler service](../../../../kinematics/.agents/skills/compiler/declarations.md#add-an-operation). State the missing behavior independently of the requesting action.

## Declare each part

| Part | Declare | Leave to the compiler |
| --- | --- | --- |
| Goal | The moving surface and the target it meets | The pose, the joint angles and the target's position |
| Contact | The surfaces that meet, the kind of contact, its support and the instants it holds between | Where the posed surfaces touch |
| Constraint | The tolerance and what to stay clear of | Whether the motion satisfies it |
| Freedom | The turns and slides the contact allows, and which parts of the body may help | The value each one takes |
| Clock | Named instants, authored durations or a movement to time | Derived seconds and feasibility |
| Effect | The events, and each change of a prop's holder | Their order among other effects |

Leave open every choice the outcome does not fix. A value you fix can exclude the only feasible motion.

Take each instant of a human operation as a name its template gives it.

## Place the files

In this package:

- Put the public function in a namespace under `src/primitives/`, grouped by the moved subject.
- Put its parameter types in `@automovie/interface`.
- Keep private builders and authored data with the declarations that need them. Apply the same boundary to shared helpers.

In a production, keep the function, its types and its data in the production's source.
