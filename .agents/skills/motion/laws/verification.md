# Motion verification

Judge motion as film, not as physics. Check only what a camera can show, at the bounds below, and check that the motion reads as natural. The vocabulary's report of its physical bounds and the specification tests decide whether an action is right.

## Bounds

Test each isolated action's goal with bounded assertions under the testing contract. Read each bound from the engine's film tolerances, never from a constant of the law's own. Check each applicable bound:

- the body against itself: at most the skin's give, 10 mm;
- any part against a rigid object: at most 2 mm;
  - A closing digit's pad may sink by its own give.
- a planted or held contact: at most 5 mm of slip while it is shown held;
- the joints: within their range of motion;
- a joint center: at most 5 mm of step between frames beyond its own motion;
- a contact site: within 5 mm and 5° of where it is held;
- another goal: within its own bound;
- balance, only for a staged physical outcome or on request;
  - Use extrapolated center of mass against the support (Hof 2005).

Measure penetration against each part's own collider, not against one radius shared by a whole limb.

Natural motion is continuous in pose and rate, including at cuts and at both joins of each prepared response. It has no jump, no out-and-back and no speed beyond the act's. Check all displayed channels. Where an impact or release intentionally changes a rate or contact, test the declared change.

## Checks that can fail

A check states the bound it tests and tests exactly that bound. A value reported with no bound is a measurement, not a pass.

Measure the displayed result, never the plan's own output. A check that compares two outputs of the same plan, or reads back the target the plan reached, cannot catch the plan being wrong. Write each expected value in the test with its citation, never reading it from the law's own data.

Read each check at the displayed frames, the phase boundaries and the shortest contact. Use a swept query the engine supports where a fast part could pass through an object between frames. State the resolution and any unproven interval.

To tell a step from fast motion, read the interval again at half its length. A step keeps its size, while motion shrinks with the interval.

Take every bound from the requirement or its study, never widening one until a case passes.

Cover statures, proportions, partners and props with independent expectations and relations such as symmetry or body scaling. Check branch boundaries, cuts within declared windows and moving tracked targets.

In tests, verify evaluation by its structure rather than a timed workload: each preparation runs once, `timeFn(t)` is pure, and no sample recomputes prepared work. Give each preparing stage fixed inputs whose getters count reads, and assert that sampling reads none. Compare sequential, repeated and out-of-order samples at the same times, also interleaved between readers of one preparation.

## Changes that move a plan

Accept a change that moves a plan when its specification tests pass within the [real-time budget](law-design.md#pose-by-time). Those tests cover its contacts, event times, refusals, seed replay and out-of-order samples. A pose that differs from the replaced output is no defect.

## Frame review

Capture all cases only when the user asks to see the action. Verify motion by bounded tests, and add a check for any visual defect those tests missed.

Review time-ordered stills from several named views. Show every held prop at every frame, and add `joint` marks where the capture tool supports them. Sample under [capture](../../visual-debugging/capture.md#times).

## Rounds

Keep each round's capture as [capture](../../visual-debugging/capture.md#rounds) sets, and keep a round only as [correction rounds](../../visual-debugging/correction-rounds.md#comparing-again) allow.
