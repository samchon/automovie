# Correction rounds

Follow the [workflow](../development/workflow.md) for the whole assignment. During research, identify the original revision, inputs, camera records and comparison conditions from existing material. Reserve new captures, measurements and trials for authorized verification.

## Finding defects

In verification, use a matched record of the original state or reproduce it from preserved inputs. For new subjects without an earlier state, judge the first capture against the design and retain it for comparison.

[Capture](capture.md#cells) the whole subject and close-ups of each part with its neighbors at every required scale, view, pass and time. Give each capture a distinct `round` name to prevent replacement. Take the subject skill's measurements and record each defect with its cell.

Judge against the real subject or recorded design. Include defects inherited from reference models or prior versions.

## Proving causes

Trace defects through generation, display, shared boundaries and derived outputs. Isolate each suspected cause in a reversible trial within the round. Keep trials separate from the candidate and from one another.

1. Vary one factor such as mesh spacing, an adjacent part, a formula term, a motion key or a light.
2. Draw the result beside an unchanged control in the [same cell](comparison.md#matched-cells).
3. Confirm the changed value reached the affected part. Attribute any change in the defect to that factor only under the tested conditions.
4. If the defect persists unchanged, check whether another cause masks the effect. Exclude a factor only where the comparison could reveal its effect.
5. Restore the control by removing only the trial's changes.

Trace contributing factors to the value or logic to correct.

## Correcting

Collect all findings before correcting any. Report each defect, its cause and contributing factors to its owner. In an authorized correction batch, fix the causes together and cover gaps with [regression checks](../development/repair.md#verification) in the workflow's test-writing step.

## Comparing again

In the next full round, repeat the measurements and recapture the complete plan under the original conditions. Set each request's `compare` key to its best earlier matched capture. Open each current still beside its match. Include the original failure and all previously preserved behavior.

Use the comparison outcome for errors alone. Read every finding and check warnings individually. Recheck unmatched intervals in the round missing coverage. If either round lacks diagnostics, report the findings comparison as unverified.

If the outcome is `worse` or a still regresses, reopen diagnosis. Identify the responsible change and any interaction with other changes. Correct or revert only the proven cause in the next batch. Preserve independent improvements and other work.

Withhold acceptance until the assembled result passes every required check, including other owners' checks.
