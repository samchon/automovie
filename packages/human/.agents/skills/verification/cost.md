# Cost

For authorized profiling of construction, realization and skin preparation, follow the [profiling limits](../../../../../.agents/skills/optimization/measurement.md).

1. Set `AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE` to `1`.
2. Require the page's last `human.skin` stage to report `prepared: host`. A reused archive measures no preparation.
3. Read phase timings from the host preparation child's standard error. Distinguish reused stages from newly computed stages before reporting the cost of a fresh preparation.

Compare stages at fixed detail and accuracy. Reject any stage slowdown confirmed beyond run-to-run variation. Report unmeasured timings as unverified.
