# Media records

## Files

<!-- @reference `automovie.layout` as the host's readProductionLayout reads it. -->

Commit redistributable images and generation requests, and keep audio and video ignored. Before saving a restricted asset, ignore a `private/` folder beside its kind and document how to restore it.

| Location | Holds |
| --- | --- |
| `docs/prompts/<purpose>/<descriptive-name>.md` | Generation requests, shared descriptions and receipts |
| `media/diffusion/images/<domain>/`, `media/diffusion/models/` | Generated images, 3D models and motion |
| Ignored `media/diffusion/audios/`, `media/diffusion/videos/` | Generated sound and video |
| `media/acquired/images/`, `media/acquired/models/` | Third-party images, 3D models and motion |
| Ignored `media/acquired/audios/`, `media/acquired/videos/` | Third-party sound, video and study footage |
| Ignored `media/capture/<film>/`, `media/automovie/<film>/` | Stills and command outputs for one film |
| `media/automovie/<film>/frames/accepted/<revision>/` | Accepted delivery sheets moved from capture |
| `media/manifest.json` | Record for every gitignored media file |

`<domain>` matches the subject's [record](../story/settings.md), with `cast` for every performer. Keep each frozen 3D form or motion clip beside its sidecar. `automovie.layout` in `package.json` moves these paths; keep media and records outside `cache` (which may be deleted at any time) and update `.gitignore` and `package.json` scripts accordingly.

## Records

Record for every request and media file, preserving original bytes and omitting secrets:

- source URL and creator, or generation request (provider, model, version, settings, prompt, input digests, job ID and seed if exposed)
- license, attribution and usage terms across code, weights, body models, data, territory and service plan
- content digest, content credentials and watermarks

### Fonts and stills

<!-- @reference `IAutoMovieFontSource` and `IAutoMovieSurfaceGraphicLayerImage` in `@automovie/interface`, with the asset ledger's `IAutoMovieAssetProvenance`. -->

Record a production-synthesized font as an `"embedded"` font source with `origin` naming its source file and builder function. Record licensed font files and every still image shown by a surface graphic as project assets with provenance `license` (using `"font"` under the font source's id for fonts), and commit font files only with that record.

## Render reports

<!-- @reference `IRenderReport` and `renderVideoImplementation` in `@automovie/host` define publication, findings and guide passes. -->

Verify `render-report.json` before consuming any output, because failed runs can leave stale videos and guide passes on disk: require `status: published`, match `source.sha256` to the video SHA-256 and, for guide passes, match `filmSha256` in `controls/record.json` and record that file's SHA-256. Re-render on mismatch.

Inspect audit `findings` in `render-report.json` and repair reported defects before accepting delivery.

`cut` lists each entry's output `liveFrames` as `[first, endExclusive)`, starting at its transition's first frame (where a dissolve still favors the prior shot or a fade is still fading out).
