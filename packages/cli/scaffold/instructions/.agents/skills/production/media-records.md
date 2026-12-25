# Media records

## Files

Commit images and generation requests where redistribution is allowed. Keep audio and video ignored. Before saving a restricted asset, ignore a `private/` folder beside its kind and record how to restore the file.

| Location | Holds |
| --- | --- |
| `docs/prompts/<purpose>/<descriptive-name>.md` | Generation requests with their shared descriptions and receipts |
| `media/diffusion/images/<domain>/`, `media/diffusion/models/` | Images, 3D models and motion from external models |
| Ignored `media/diffusion/audios/`, `media/diffusion/videos/` | Their sound and video |
| `media/acquired/images/`, `media/acquired/models/` | Third-party images, 3D models and motion |
| Ignored `media/acquired/audios/`, `media/acquired/videos/` | Third-party sound, video and study footage |
| Ignored `media/capture/<film>/`, `media/automovie/<film>/` | Stills, and what the commands write for one film |
| `media/automovie/<film>/frames/accepted/<revision>/` | Accepted delivery sheets moved from capture |
| `media/manifest.json` | One record for every media file Git does not hold |

`<domain>` is that of the subject's [record](../story/settings.md), `cast` for every performer whatever its body. Keep a frozen 3D form or motion clip with its sidecar.

<!-- @reference `automovie.layout` as the host's readProductionLayout reads it. -->

`automovie.layout` in `package.json` moves these folders. Keep media and records outside its `cache`, which may be deleted at any time, and update `.gitignore` and the scripts of `package.json`, which name only the defaults.

## Records

Record for every request and media file:

- source URL and creator, or the generation request with provider, model, version, settings, prompt, input digests, job ID and seed if exposed
- license, attribution and usage terms, for code, weights, body models, data, territory and service plan each
- content digest, content credentials and watermarks

Preserve the original bytes. Omit secrets.

### Fonts and stills

<!-- @reference `IAutoMovieFontSource` and `IAutoMovieSurfaceGraphicLayerImage` in `@automovie/interface`, with the asset ledger's `IAutoMovieAssetProvenance`. -->

Record a font the production synthesizes in its own code as an `"embedded"` font source, whose `origin` is the source file and function that build it. Record a licensed font file, and every still image a surface graphic shows, as a project asset whose provenance carries its `license`, for a font with a `"font"` use under the font source's id. Commit a font file only with that record.

## Render reports

<!-- @reference `IRenderReport` and `renderVideoImplementation` in `@automovie/host` define publication, findings and guide passes. -->

Check `render-report.json` before using an output, because a failed attempt can leave the previous video and guide passes in place. Require `status: published` and match `source.sha256` to the video's SHA-256. For guide passes, match `filmSha256` in `controls/record.json` to that digest, and record the SHA-256 of that file, which seals every frame digest. Render again if verification fails.

A finished render is always published with its audit `findings` in `render-report.json`. Inspect `findings` and repair what they report before accepting the delivery.

The report's `cut` lists each entry's output `liveFrames` as `[first, endExclusive)`. An entry starts at its transition's first frame, where the picture still shows mostly the previous shot in a dissolve, or only the shot fading out in a fade's first half.
