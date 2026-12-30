# Cost

Use [operation counts and profiling limits](../../../../../.agents/skills/optimization/measurement.md) for each stage. Run no local benchmark, profile or wall-clock measurement without an explicit user order. Apply the timing instructions below only in authorized verification.

Time [realistic construction](../construction/preparation.md) from the person's parameters through the complete neutral mesh. Include inference, required calibration, sketches, lofts, unions, differences, connector fitting, trimming and final positions, indices and normals. Keep this work alone within the slider budget of 100 ms. Aim for less than 50 ms.

Report the first cold call separately from independent full calls on repeat, edit and undo. Verify that every call computes all regions. Compare the complete mesh, form and ordered findings at the same sampling density and accuracy. Never sum nested intervals.

Report motion rig assembly, binding, contacts, hair, textures, clothing, encoding, rendering and presentation separately when in scope. For interactive use, distinguish loading a prebuilt figure from constructing one. Measure input through the first visible frame showing that edit. Report result availability and canvas copy separately. Never use either as proof of visibility.

Compare stages at fixed detail and accuracy. Reject any stage slowdown confirmed beyond run-to-run variation. Report unmeasured timings as unverified.

## Capture host

For authorized profiling of the capture host, use its stage timings to locate preparation costs. Measure construction separately through trimming and final normals, before binding. Never substitute the shorter surface stage or the longer bound skin stage.

1. Set `AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE` to `1`.
2. Require the page's last `human.skin` stage to report `prepared: host`. Exclude reused archives from preparation timings.
3. Read phase timings from the host preparation child's standard error. Identify any reused stages. Verify fresh construction [independently](skin.md).
