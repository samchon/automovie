# Compiler and engine campaign handover

Continue [#7747](https://github.com/samchon/automovie/issues/7747) from the [execution plan](compiler-execution-plan.md). The plan contains the selected source paths, proposed test names, independent examples and PowerShell commands. The tracker and its nine direct sub-issues are the live work list. Previous assignments and timing estimates do not establish the state of this campaign.

## 1. Starting state

The design reference is [501d0b98157](https://github.com/samchon/automovie/commit/501d0b9815775f38b08a27e967859e2134701b3c). The [preceding stabilization work](https://github.com/samchon/automovie/pull/7738) has its own checks. Link the new implementation to the campaign and record the actual starting revision after the transition. Check the current branch, head, working changes and live checks before making any change. Keep the reference fixed when the implementation branch moves. Also compare each candidate to its immediate predecessor.

The design and publication are complete. Two authors challenged one another’s proposals and rechecked the whole plan after the integration review. All nine issues were open when published. No product implementation, benchmark, performance gain or passing test run is claimed here. Reconcile later results against the live issues before assigning an owner.

## 2. Read before editing

Read the root instructions, the relevant workspace instructions and their linked skills. Follow the development workflow, testing, optimization and review rules. Start at the declaration and trace each changed decision through its callers, output and findings. Use the issue's independent example to disprove a proposed shortcut before extending it to other cases.

## 3. Work in dependency order

| Item | Issue | First task |
| --- | --- | --- |
| 0 | [#7748](https://github.com/samchon/automovie/issues/7748) | Reconcile the two session instrumentation tests, then prove the fresh controls independent. |
| S1 | [#7749](https://github.com/samchon/automovie/issues/7749) | Change one wanted frame in consecutive prepared checks and count the exact affected callbacks. |
| S2 | [#7750](https://github.com/samchon/automovie/issues/7750) | Switch the motor and reaction fixture between directed and coupled motion. |
| S3 | [#7751](https://github.com/samchon/automovie/issues/7751) | Retain the improving midpoint even when all fixed-time paths exceed the acceleration limit. |
| S4 | [#7752](https://github.com/samchon/automovie/issues/7752) | Trace the second range evaluation through the report and force the measurement reader. |
| A5 | [#7753](https://github.com/samchon/automovie/issues/7753) | Keep both local crossings at an absolute epoch of 2^53 seconds. |
| A6 | [#7754](https://github.com/samchon/automovie/issues/7754) | Verify the strict sphere margin before measuring additional Physics exclusions. |
| A7 | [#7755](https://github.com/samchon/automovie/issues/7755) | Compare a new record and an existing one with equal subtrees and different parents. |
| A8 | [#7756](https://github.com/samchon/automovie/issues/7756) | Verify the repeated tilt write on a shared slot before considering hardware changes. |

Complete 0 first. Start with the existing partitions in S1. Pass their actual inputs to S2 and use the resulting coupling only after clock resolution. S3 can test a complete solve independently. S4 starts with exact questions. Extend coverage with A5 and A6 only after their own correctness checks. Measure before A7 or A8 adds storage or hardware paths.

## 4. Decisions to preserve

- A changed origin can produce an equal value. Replace its directed reads on success and verify a later edit of the old and new origins. A new session with a caller-owned store may still be warm.
- A fixed root can have a moving joint. Keep a producer and reader separate until unknowns, a cycle or an actual reaction require simultaneous work.
- A bound that excludes success can still permit a better result. Keep the best pose, origin, residual and all other findings.
- A pose hit cannot discharge a check. Retain the original sides of cuts, loads, history, tolerance calculations, uncovered spans and ordered witnesses. Recompute aggregate slip across the join.
- Keep a strict margin separate from penetration. A witness time can round differently from the entry ordering. Propagate uncertainty to the caller.
- Keep immutable data and ownership separate from the revision and lifetime of its consumers. Charge the actual surviving allocations. Keep physical acceptance on the CPU and evaluate any accelerator through delivery.

## 5. Verification and reporting

Use PowerShell throughout. Run each listed local Vitest selection with its path and title filter, one worker and a 45-second stop. Check live runs and acquire the package lock and one of four host slots first. Release both after exit. Read a completed pass of the shared type watch after the last edit. Leave long cases and full suites to CI.

Gather the full round before changing anything. Group every failure by cause, including pre-existing failures affecting the comparison. Correct the batch and repeat the whole round. Never loosen a tolerance, change the checked interval or raise a timeout to obtain a pass. Use no JavaScript workers.

Record the candidate commit and checks, first mismatch or matching fields, saved and added operations, memory, timing distribution, failure counts and outstanding uncertainty. Keep counted trials separate from timing. A faster wrong answer is a failed comparison. A correct reduction within timing variation is a work saving with an undecided time effect.

## 6. First action

Open [#7748](https://github.com/samchon/automovie/issues/7748) and compare `motionTrials.test.ts` with `sessionTrace.test.ts` at the reference. Record the baseline disagreement, preserve both controls and locate the earliest divergent observation before interpreting any runtime. Keep [#7747](https://github.com/samchon/automovie/issues/7747) open while any child remains open.
