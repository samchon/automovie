# Verify checker compatibility

Preserve valid `AutoMovieEvidenceConfig.create` options. Fix rules that accept false citations or reject valid ones across productions.

In [public API tests](../../../src/config/AutoMovieEvidenceConfig.public.test.ts), compare the exact claims returned by `AutoMovieEvidenceConfig.create` for a layer and folder unknown to the builders. Cover every [stage exception](stages.md) and [layout error](layouts.md). Require the comparison to fail on any difference in the returned claims, stage exceptions or layout errors.

Outside tests, import only types from `@wrtnlabs/evidence`.

Keep one shared file matcher and add no second matcher. On each checker upgrade, run the [file selection comparison](../../../src/internal/selection/createFileSelection.test.ts) during [verification](../../../../../.agents/skills/development/workflow.md#rounds) under [local runs](../../../../../.agents/skills/development/testing/running.md#local-runs) and CI. Require agreement with `EvidenceFileGlob` on file matches and directory traversal.
