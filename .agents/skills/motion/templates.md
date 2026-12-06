# Template authoring

An action template is an action law that `motions` registers and ships. Call it an action template, never a motion template: a motion is the sampled pose output, and an action is a named movement. It holds only what [a law holds](laws/law-design.md#what-a-law-holds), and it composes the public commands and kernels that [primitive authoring](primitives/SKILL.md) owns.

Declare each template once, as one function on its `AutoMovieMotionHuman*` public owner that returns its law, with its JSDoc there alone. Add no wrapper module, inner namespace per law or second copy of its JSDoc.

## Choosing the form

Use the first form that expresses the act:

1. A composition of shipped templates through the grammar's operators.
2. A row: a shipped template under its own name, with some parameters fixed.
3. An entry in the data table of the template that owns the family.
4. A new template, for an act that no shipped template plans.

A row inherits its template's fit, refusals and checks. A new template may declare a new support or an outcome rule between performers.

A family's templates must express every movement of its domain. When a production would have to compose primitives for such a movement, add the missing template, row or operator.

## Adding a template

1. Read the family issue and primary studies.
   - Find timing, key poses and novice and expert measurements.
2. Specify its [law design](laws/law-design.md), [contacts](laws/contacts.md) and [variation](laws/variation.md).
   - Set its [effector goals](laws/effector-goals.md).
3. Place its keys under [pose by time](laws/law-design.md#pose-by-time).
4. [Declare cuts](laws/transitions.md#declared-cuts) from it and from the actions that can lead into it.
5. Write [bounded checks](laws/verification.md) for its bodies, supports and compositions.
   - Derive the bounds from the study.
6. Unit-test its plan under [template checks](#template-checks).
7. Run focused tests, fix by cause, and cite studies in the law and sub-issue.

## Missing primitives

When a template needs a capability that no primitive provides, stop that template at once and report the missing capability to its owner. Never fill the gap with logic or an algorithm of the template's own.

The capability lands first at its owner under [primitive ownership](primitives/ownership.md#missing-capabilities). Record the reason the template waits in the family's sub-issue.

## Template checks

Add `@mechanics delegated` to the public template's JSDoc when public commands, grammar operators and kernels own all motion calculations. Use `@mechanics local <calculation>` when the template or a private helper still computes motion. Describe the calculation to move to a primitive.

Tag the public namespace function that returns or registers the action. A private callback or a descriptor for another tagged template carries no separate tag. A row's mechanics include those of the template it calls.

Review computed inputs and dynamic paths before asserting delegation.

A template only combines primitives and commands, and its primitives' unit tests verify every computation it calls. Verify the template by unit tests on its plan. For representative inputs, assert the primitives and commands it composes, their order, parameters and timing, and its refusals.

A template test asserts no solver property, such as IK accuracy, swivel, curve shape, collision math, release physics or convergence; that test belongs to the primitive. Move any computation the template owns to its own owner, with its own unit test.

Build no whole take or rendered figure in a template test. Scenarios cover the rendered result.

Own your templates' tests under [test ownership](primitives/testing.md#test-ownership).

Check each template on these points under [motion verification](laws/verification.md):

| Check | Asserts |
| --- | --- |
| Data | Key order, events, contact windows, declared cuts and cited bounds |
| Timing | Event times equal the cited phases, written in the test |
| Contacts | The [bounds](laws/verification.md#bounds) on the displayed frames |
| Outcomes | The selected outcome, or a refusal with the feasible range |
| Refusals | Each documented refusal, beside an adjacent admitted value |
| Seeds | [Draws that replay](laws/variation.md#independent-draws), with fixed cues kept |
| Pose by time | The [structural checks](laws/verification.md#checks-that-can-fail) |

Check data and timing on the plan alone, with every row's data in one table-driven case per family. Cover a family's rows with a pairwise covering array of the decisions they select, `tooling/test-runner/src/support/motions/motionCoveringArray.ts`, rather than one take per row.

Keep a feature test that exposes a defect. Fix the defect at its owner in the same pull request, never by a workaround in the template. Record failed measurements and remaining failures in the family's sub-issue.
