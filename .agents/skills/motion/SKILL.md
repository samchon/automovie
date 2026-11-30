---
name: motion
description: Sets how motion is designed, authored and verified in this repository.
---

# Motion

Develop installable actions and the grammar that composes the performance of people, animals, vehicles, fixtures and props. Follow [laws](laws/SKILL.md) to design and verify each action's interactions with supports, props, partners and targets.

## Choosing the form

Use the first applicable form.

1. A composition of shipped actions through the grammar's operators.
2. A row: a shipped action under a name of its own with some parameters fixed.
3. An entry in the data table of the action that owns the family.
4. A law of its own, for an act that owns what no shipped action plans.

A row inherits its action's fit, refusals and checks. A law can own new support, an outcome rule between performers or an independent planner. Build its clock, base and parts from the authoring layer's public owners, never from local math.

Add missing composition axes and operators in the grammar's owner. Add reusable motion primitives such as support geometry, kinematics and time queries in `@automovie/engine`. Compose both through their public APIs in action templates.

## Adding an action

1. Read the family issue and primary studies.
   - Find timing, key poses and novice and expert measurements.
2. Specify the [law inputs and events](laws/declaration.md), [contacts](laws/contacts.md) and [variation](laws/variation.md).
   - Set [effector goals and reach](laws/authoring.md).
3. Plan its knots, branch points and pure pose function under [pose by time](laws/transitions.md#pose-by-time).
4. [Declare cuts](laws/transitions.md#declared-cuts) from this law and from the actions that can lead into it.
5. Write [bounded checks](laws/verification.md) for relevant bodies, supports and compositions.
   - Derive the bounds from the study.
6. Run focused tests and fix by cause. Cite studies in the law and sub-issue.

Keep any feature test that exposes an outside defect. Record failed measurements and remaining failures in the family's sub-issue and fix the outside defect at its owner in the same pull request.

## Owners

The [package boundaries](../project/SKILL.md#packages) say which package owns action laws and which owns universal motion machinery, retargeting included. Read the owning package before writing a helper, and port algorithms as [algorithms](../development/convention.md#algorithms) require.

## Checks and capture

The specification tests and the vocabulary's own report of its physical bounds decide whether an action is right. Run the tests that concern the change by name.

Give each function a minimal unit test on typed synthetic or stored inputs, with expected values computed by hand from closed forms or references. Test motion on stored prepared bodies, such as polygon men at Human parameters, across the bodies [verification](laws/verification.md) requires. Run no simulation in a test or a diagnosis, and build no figure or whole take in a unit test.

Capture [all cases](laws/verification.md#frame-review) only when the user asks to see the action. Verify motion by bounded tests and add a check for any visual defect those tests missed.
