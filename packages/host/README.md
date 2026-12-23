# @automovie/host

New productions install `@automovie/host` with the SDK. When upgrading an older production, match the host to the version printed by `pnpm exec automovie --version`.

- With the `automovie` catalog, add `@automovie/host` to that catalog in `pnpm-workspace.yaml` using the SDK's version. Add `"@automovie/host": "catalog:automovie"` to the production's `devDependencies` and run `pnpm install` at the workspace root.
- Without a catalog, run `pnpm add -D @automovie/host@<version>` in the production folder, replacing `<version>` with the matching release.

The `automovie` launcher resolves `@automovie/host/executable` from the production folder. The host loads the selected operation and uses the production's SDK and tools. Capture, inspection, checks, rendering, review, delivery and motion archives run in Node. Import host APIs directly from `@automovie/host` in new Node code. Move production API imports from `automovie` to `@automovie/host` and replace the `AutoMovieCli` prefix with `AutoMovieHost`. For capture sessions use `AutoMovieHostCaptureSession.open`. The root exposes typed operations. The executable accepts the original argument vector.

The launcher handles `create`, `add` and version requests on its own and forwards every other command to the host. The host lists its commands and their options in help. The CLI ships the production and workspace scaffolds.

## Export glTF or GLB

Install the matching `@automovie/exchange` in the production. Save its `docs/export.md` module example as `model.ts`. The host executes the selected module in Node. Use trusted production code.

```powershell
pnpm exec automovie export --module model.ts --strict --preview
pnpm exec automovie export --module model.ts --format glb --out figure --report audit.json
```

Both commands prepare the asset and print a JSON report on success. Preview writes no delivery files. The second command stages the entire delivery beside the new destination before renaming it. Keep the parent directory available and leave the destination absent. The host refuses existing destinations and linked ancestors. A forced process termination can leave an unpublished staging directory.
