# `@automovie/exchange`

Decode glTF, GLB and VRM models, WAVE audio, PPM images and TrueType fonts. Export generated models, selections or scenes to glTF or GLB with supported rigs, morphs and bound animation. A hard-cut production yields one document per selected shot occurrence and a timeline. Your application owns file and network access.

## Install or upgrade

New scaffolded productions include this package. To upgrade, replace `@automovie/ingest` with `@automovie/exchange` in imports and dependencies. Keep the `AutoMovieIngest*` names.

- With the `automovie` catalog, add `@automovie/exchange` to that catalog in `pnpm-workspace.yaml` at the matching SDK version. Use `"@automovie/exchange": "catalog:automovie"` in each consuming production's `dependencies`. Remove the old catalog entry once all members have migrated. Run `pnpm install` from the workspace root.
- Without a catalog, use the matching SDK release in the consuming project's `dependencies` and run `pnpm install`.

## Decode WAVE audio

Pass the file bytes and the output sample rate in hertz. The decoder returns mono samples and throws on unsupported or malformed WAVE input.

```ts
import { AutoMovieIngestAudio } from "@automovie/exchange";

export function decodeRain(bytes: Uint8Array) {
  return AutoMovieIngestAudio.decodeAsset({
    path: "audio/rain.wav",
    bytes,
    sampleRate: 48000,
  });
}
```

## Write an asset

Pass a request and a source that keeps the requested revision immutable until release. The [glTF and GLB guide](docs/export.md) shows how to select placements and set loss limits. To run from the production folder, use the [CLI module example](docs/export.md#run-the-production-command). This SDK example needs no external files.

```ts
import { AutoMovieExport } from "@automovie/exchange";

export async function deliver(props: AutoMovieExport.IProps) {
  const admission = AutoMovieExport.admit(props);
  if (!admission.success) return admission;
  const prepared = await admission.value.prepare();
  if (!prepared.success) return prepared;
  return prepared.value.write();
}
```

For external resources, pass a resolver to `prepare` that returns the requested bytes or `null`. Admission checks the request against the captured generation. Preparation checks the conversion and exposes a preview in `prepared.value.report`. If you stop before consuming a successful admission or prepared writer, call its `dispose()`.

On failure, inspect `errors` and the partial report in `value`. On success, keep `value.report` with the project and save `value.files` using their relative names. For a production, read `timeline.json` to locate the shot documents. Check `value.cleanupError` for a failure to release the source after writing.
