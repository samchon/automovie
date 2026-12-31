# Media records

## Files

Include redistributable images and generation requests in authorized commits. Keep audio and video ignored by Git. Before saving a restricted asset, ignore `private/` beside its kind and document how to restore it.

| Location | Holds |
| --- | --- |
| `docs/prompts/<purpose>/<descriptive-name>.md` | Generation requests, shared descriptions and receipts |
| `media/diffusion/images/<domain>/`, `media/diffusion/models/` | Generated images, 3D models and motion |
| Ignored `media/diffusion/audios/`, `media/diffusion/videos/` | Generated sound and video |
| `media/acquired/images/`, `media/acquired/models/` | Third-party images, 3D models and motion |
| Ignored `media/acquired/audios/`, `media/acquired/videos/` | Third-party sound, video and study footage |
| Ignored `media/capture/<film>/`, `media/automovie/<film>/` | Stills and command outputs for one film |
| Ignored `media/automovie/<film>/frames/accepted/<revision>/` | Accepted delivery sheets moved from capture |
| `media/manifest.json` | Record for every gitignored media file |

Match `<domain>` to the subject's [record](../story/settings.md), using `cast` for every performer. Keep each frozen 3D form or motion clip beside its sidecar.

If `automovie.layout` in `package.json` moves these paths, update `.gitignore` and `package.json` scripts. Keep media and records outside `cache`.

## Records

Preserve original bytes. Record these details for each request and media file, omitting secrets.

- source URL and creator, or generation request (provider, model, version, settings, prompt, input digests, job ID and seed if exposed)
- license, attribution and usage terms across code, weights, body models, data, territory and service plan
- content digest, content credentials and watermarks

### Fonts and stills

- For a production-synthesized font, use an `"embedded"` font source and name its source file and builder function in `origin`.
- For licensed `"asset"` font files and project surface-graphic stills not carried by a prop's model, export their `IAutoMovieAssetProvenance` records (project-relative `path`, `sha256:` `digest` and uses) as `assets` from `src/assets.ts` (or `automovie.layout.assets` in `package.json`) so the host serves the matching TrueType font or PNG, JPEG or WebP bytes, and pass the matching `IAutoMovieAssetLedger` on `IAutoMovieSequence.ledger` for any sequence whose shots use them.
- For an `"asset"` font file, include `license` and a `"font"` use under the font source's ID. Include font files in authorized commits only when the license permits redistribution and the record accompanies them.
- For a project surface-graphic still, record a `"surface-graphic"` use under the shot's ID.

## Render reports

Before using a video or guide pass, verify `render-report.json`. Re-render on mismatch.

1. Require `status: published`.
2. Match `source.sha256` to the video's SHA-256.
3. For guides, match `filmSha256` in `controls/record.json` to the same video digest. Record the SHA-256 of the controls file.

Inspect audit `findings` in `render-report.json` and repair reported defects before accepting delivery.

Read each entry's output `liveFrames` in `cut` as `[first, endExclusive)`. Count from the first transition frame, even when a dissolve still favors the prior shot or a fade is still fading out.
