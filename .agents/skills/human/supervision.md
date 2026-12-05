# Human supervision

Apply this policy with the multi-agent [supervisor](../multi-agent/supervisor.md) and [audit](../multi-agent/audits.md) rules whenever supervising Human work, and read it again after a resume or handoff. The owner of each Human change does the work it names. The supervisor checks that work in the owner's diff, records and captures, and sends each violation to the owner as a finding.

## Audit checks

1. Confirm the checkout, branch, worktree state, published revision, active writers and next pending acceptance step. Read the issue, PR, handoff, last audit, applicable construction rule and evidence for the last accepted result. Record user corrections as requirements.
2. Start the audit clock immediately. Set the next deadline ten minutes after the start and maintain that schedule during code edits, fits, verification, worker waits and CI waits. Bound waits by the next deadline. Use actual local time with its offset. When an audit runs late, record the scheduled and actual time and the reason. Continue on the established cadence.
3. Assign one writer per coupled source. Give each worker the actual owners, scope, governing user rules, expected evidence and output locations. Use fewer workers when their work overlaps or shares a mutable input. Use PowerShell for shell commands and include that rule in every worker brief. For Campaign #3151, stay in the designated checkout and use tracked inspection tools. If those tools cannot read a reference format or expose the needed evidence, use a bounded temporary probe. Record the inputs and method, put reusable inspection at the owning tool and remove the scratch files. Keep private references and captures in Human's local ignored evidence directory.

At each audit, record each check below as verified, violated or pending, with its evidence.

- Scope and sequence
  - Record the work, exact revision, first pending gate and accepted baseline.
  - The work follows the dependency order.
  - Connection changes stay apart from wider parameterization.
- Source and basis
  - The actual diff meets [research](research.md).
- Geometry owner
  - The parent loop, its position and transverse derivative are identified.
  - The child's first curve and the common parameter map are identified.
  - Each crack, fold or turn is traced to its source curve or correspondence.
  - The fix corrects the source line where the surface exposes the fault.
- Code structure
  - Each added curve, special case or correction has a measured cause.
  - No superseded trial path remains in the delivery scope.
- Whole failure set
  - The record covers every rejection branch, inlet and outlet it reaches.
  - It covers opposite and same-region intersections and nearby parts.
  - It covers topology and visible defects.
  - It gives each phenomenon's root cause, contributing factors and uncertainty.
- Actual appearance
  - Open the owner's captures yourself.
  - Each changed joint and its neighbours pass the [form gate](verification.md#form-and-measurements).
  - Record the visual improvement and any regression.
  - The owner's measurements diagnose each finding.
- Cost and ownership
  - Record the start time and wall time of active fits.
  - The owner profiled expensive work by scope and stage.
    - The profile gives variables, calls, points and time per stage.
  - Check retained state and lifetimes.
  - Each immutable scope is prepared once per invocation, with a partial reader.
  - No module-level, `WeakMap` or serialized-key cache, stash or last result.
  - Each table is filled once in its prepared scope and read by index.
- Reusable work
  - A rejected candidate keeps its receipts, evidence and verified improvements.
  - The exact reusable changes and their verification are named.
  - No failed trial remains in the emitted geometry or the delivery diff.
- Delivery status
  - Read each gate from the revision actually checked.
  - Name each result's scope, such as a section proof or the assembled figure.
  - List unverified requirements and the next action by owner.

## Long fits

A fit that takes minutes needs its recurring cost redesigned. At fifteen minutes, its owner stops the fit and profiles its bounded stage before retrying. The profile records the number of variables, evaluations and points and the repeated work. The owner compares the old and new paths on the same declared scope. A longer limit needs a change to the governing user instruction. Record a fit that runs past fifteen minutes as a finding.

## Correcting by cause

The owner runs each round under [correction rounds](../visual-debugging/correction-rounds.md), with these Human requirements.

The owner preserves the failing input, revision, camera settings, witness positions and the failing check's output. It traces every refusal route the failing input reaches, and inspects the measured failure set before any production correction. It tests diagnostic hypotheses against fixed evidence.

The owner groups all symptoms by source owner and cause, and pairs each group with one causal change and evidence that can disprove it. The groups include failures at dependent boundaries and in unaffected neighbouring domains, so the next verification catches regressions. For example, a join that changes from crossing its neighbour to folding within itself is one group. Its cause lies in the original curve order, shared tangent plane, sidedness or same-region orientation.

If a fix makes another refusal appear, or symptoms migrate between regions, the owner stops tuning the affected design. It reopens the original anatomy, parameterization, ownership and prior research. It checks the full refusal set on the same input, and replaces the incompatible rule or representation at its source.

The owner keeps the smallest set of source curves and shape controls that expresses the measured anatomy and shared boundary jets. Those curves hold the branch registration and continuity. It captures the complete visual debugging set once on the combined candidate, reads its geometry diagnostics and records one disposition. A rejection starts from the full evidence set.

## Audit reports

Report every scheduled audit, including intervals with no new result. Record unavailable evidence and the action that will obtain it. Give a user correction, blocked run, rejected candidate or published checkpoint its own dated entry when it changes the direction of work.

Use this record, with enough detail to repeat each judgment:

```text
Scheduled / actual / next audit time and offset
Branch, revision and local state
Issue gate, owner, active processes and elapsed times
User rules checked and any violation with corrective action
Evidence opened or measured, including paths, inputs and revision
Phenomenon | Root cause | Contributing factors | Evidence | Disposition
Source changes and reusable verified work
Complete next verification set and unresolved gates
Next action, owner and deadline
```

Report design, implementation, verification and publication separately when their states differ, and state how each estimate was obtained.

## Before delivery

Before a code checkpoint is pushed, check that its owner ran the affected packages' repository build. The owner's record gives the command, the checked revision and any difference between the built checkout and the staged files. Check that the owner captured the built geometry with the tracked visual debugging tools, with each capture's exact revision.

Inspect the affected assembly and neighbours on the delivery revision under the issue's whole-figure and CI gates. Use matched images for realistic skin acceptance, and record the capture's topology and clearance observations when required. Check exact-head CI before changing [pull request](../pull-request/SKILL.md) readiness.
