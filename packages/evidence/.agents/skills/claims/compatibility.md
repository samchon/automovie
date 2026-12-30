# Verify checker compatibility

Preserve valid `AutoMovieEvidenceConfig.create` options. Fix rules that accept false citations or reject valid ones across productions.

In [public API tests](../../../src/config/AutoMovieEvidenceConfig.public.test.ts), compare the exact claims returned by `AutoMovieEvidenceConfig.create` for a layer and folder unknown to the builders. Cover every [stage exception](stages.md) and [layout error](layouts.md).

Outside tests, import only types from `@wrtnlabs/evidence`.

For each checker upgrade, include the [file selection comparison](../../../src/internal/selection/createFileSelection.test.ts) in the [whole mission's verification round](../../../../../.agents/skills/development/workflow.md#rounds). Follow the [local run limits](../../../../../.agents/skills/development/testing/running.md#local-runs) and run full suites in CI. Require the shared matcher to agree with `EvidenceFileGlob` on file matches and directory traversal.
