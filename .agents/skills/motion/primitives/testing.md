# Testing

Primitives carry every responsibility for motion's computation, and the unit suites of their internal functions verify it. Test each function's results, physical limits and refusals. Run its [structural checks](../laws/verification.md#checks-that-can-fail).

## Unit tests

Write the suites under [unit tests](../../development/testing/unit.md), on typed synthetic or stored inputs. Compute expected values by hand from closed forms or the open-source reference.

Test motion on stored prepared bodies, such as polygon men at Human parameters, across the bodies [motion verification](../laws/verification.md#checks-that-can-fail) requires.

Run no simulation in a test or a diagnosis. Build no figure or whole take in a unit test.

Keys fitted apart can take swivels on different admissible arcs. Cover that case: the displayed joint stays within its limits and clear of the body at every frame between the keys.

## Test ownership

Each motion worker owns every test in its scope. Rewrite a test that breaks the current rules instead of patching it.

## Consumers

A primitive change moves the plan of every template that composes it. Run those templates' plan tests, and accept the change under [changes that move a plan](../laws/verification.md#changes-that-move-a-plan).

Give each reader a template test needs, such as displayed bones, hand surfaces and colliders, a public entry and its own test.

For a reader with a channel demand, verify the requested values against independent expectations. Count reads outside those channels and their dependencies during sampling and require zero.

## Cost

Measure every change to a primitive on each case it affects, with the same inputs and the same tree before and after. Report the CPU time of preparation, of sampling every frame, and of both against the take's duration, the [real-time budget](../laws/law-design.md#pose-by-time). Fix an unexplained increase at its cause before the change lands.

Report single-action, composite and full-take timings separately. Measure matched baseline and candidate runs on an uncontended machine in alternating order, and record the baseline commit, concurrent process count, median and worst-case timings. Verify forward, reverse and shuffled sampling determinism and zero post-prepare recomputation under [work-count guards](../../development/testing/unit.md#work-count-guards).

Time compile and module loading, fixture and scene preparation, motion preparation and sampling apart. When a fixture is the cost, shrink it to the smallest test that keeps the public behavior and its coverage. When product computation is the cost, count each solve and fit by caller and instant. Remove calls away from key instants before making a kernel faster or a tolerance looser.

A change made for speed keeps every result within a stated film tolerance of the baseline, never a tuned number, and reports the measured difference. A change beyond that tolerance is accepted only as one that moves a plan.
