# Template authoring

An action template is an action law that `motions` registers and ships. It holds only what [a law holds](laws/law-design.md#what-a-law-holds), and it composes the public commands and kernels that [primitive authoring](primitives/SKILL.md) owns.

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
6. Add its whole-take test under [template checks](#template-checks).
7. Run focused tests, fix by cause, and cite studies in the law and sub-issue.

## Missing primitives

When a template needs a capability that no primitive provides, the capability lands first at its owner under [primitive ownership](primitives/ownership.md#missing-capabilities). Until then the template waits, with its reason recorded in the family's sub-issue.

## Template checks

Give each template a whole-take test: a performance that plays the template and asserts the motion audit, `AutoMovieMotionHumanVerdicts`, reports no finding. `test/src/features/internal/assertTakeClean.ts` makes that assertion. The test catches the crashes and audit failures that unit tests let through.

Test the template's timing, contacts and outcomes through its public entry.

Keep any feature test that exposes a defect outside the template. Fix that defect at its owner in the same pull request, and record failed measurements and remaining failures in the family's sub-issue.
