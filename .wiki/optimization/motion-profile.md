# Motion profile installation

[Shard 8 at `83e98ebbdf`](https://github.com/samchon/automovie/actions/runs/49460209083/job/152255115782) stopped before the first case. The installer for `ffmpeg-static@5.3.0` received HTTP 403 for the Linux x64 binary at release `b6.1.1`. The other 15 shards installed successfully. The missing JSONL file followed from the skipped profile step.

[The worker bundler](../../website/build/profileRun.mts) uses the website's development dependency on esbuild. [The worker](../../website/build/profileWorker.ts) computes scene takes through the gallery. A full workspace install also pulls in the CLI through development links from motions, archetypes and human. Only the CLI importer in the lockfile requests `ffmpeg-static`.

[The workflow](../../.github/workflows/motion-profile.yml) uses [pnpm's `--filter-prod`](https://pnpm.io/filtering#--filter-prod-filtering_pattern) to follow the website's production edges when selecting workspace projects. Each selected project keeps its development tools and allowed install scripts. A production-only install would drop esbuild.

On the next run, check that each frozen install retains esbuild and skips the FFmpeg download. Confirm all 16 JSONL uploads and the report's coverage check. A rerun of the old commit still uses the full workspace.
