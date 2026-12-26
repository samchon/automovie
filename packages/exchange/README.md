# `@automovie/exchange`

Decode external media and export generated assets in memory. Your application reads the input bytes, resolves external resources and saves the returned files. The [host](https://github.com/samchon/automovie/blob/master/packages/host/README.md) provides a production command for writing a delivery to disk.

## Choose a reader

| Input | Public API | What to inspect |
| --- | --- | --- |
| glTF or GLB | `AutoMovieIngestGltf.inspect` | Nodes, skins, joint mappings, takes and findings |
| A parsed glTF Transform document | `AutoMovieIngestDocument.skeletons` | Rest and bind data for the joints in each skin |
| Recorded movement | `AutoMovieIngestMotion` | Source links, tracks, timing and declared mappings |
| WAVE audio | `AutoMovieIngestAudio` | Sample rate, channels and mixing decisions |
| MIDI or MusicXML | `AutoMovieIngestMidi`, `AutoMovieIngestMusicXml` | Written notes, playback order, unsupported features and findings |
| Binary PPM images | `AutoMovieIngestPpmImage` | Transfer convention and sample depth |
| TrueType fonts | `AutoMovieIngestFont` | Outlines, metrics, names and kerning |
| Cube lookup tables | `AutoMovieIngestCubeLook` | Colour transform data |

## Import a take

Choose a take by ID after inspecting the file. A model can have no animations or several.

```ts
import { AutoMovieIngestMotion } from "@automovie/exchange";

export function readTake(bytes: Uint8Array, take: string) {
  const source = AutoMovieIngestMotion.readGltf(bytes);
  const prepared = AutoMovieIngestMotion.prepare({ source, take });
  return { reading: source.reading, prepared };
}
```

Check `source.reading.findings` for changes made during decoding and `prepared.findings` for selection problems. For BVH, pass `metersPerUnit` and `maxValues` to `readBvh`. Supply `basis` when the source axes need rotation. Use `AutoMovieIngestJoints.propose` to suggest correspondences from joint names and confirm the mapping against the target rig.

Pass the prepared `clip` and `links` to [`AutoMovieKinematicsClipFitting.fit`](https://github.com/samchon/automovie/blob/master/packages/kinematics/README.md#fit-an-imported-take) with the target rig, body ID, starting instant, mapping and tolerance. Use [recovery](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way) to reconstruct editable geometry from observations.

## Decode a sound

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

`decodeAsset` produces mono samples at the requested rate. Use `decodeSound` to keep channels separate or supply a mixing matrix. `admitRecording` and `admitReceipt` compare speech audio with its accompanying record. Read the findings before using a recording that differs from its receipt.

## Export a model or scene

`AutoMovieExport.model` describes a model delivery. `AutoMovieExport.write` performs the conversion in one call. To inspect the conversion before writing, keep the source revision fixed and use the staged API.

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

Admission checks the request against the source. Preparation exposes the preview in `prepared.value.report`. If you stop after either successful step, call `dispose()` on the unconsumed value. On success, save `value.files` under their relative names and keep `value.report`. On failure, inspect the errors and the partial report.

The [delivery guide](https://github.com/samchon/automovie/blob/master/packages/exchange/docs/export.md) covers glTF and GLB, supported animation, resource resolution and loss limits. [Render](https://github.com/samchon/automovie/blob/master/packages/render/README.md) can prepare a staged performance. For an editing application, use [`AutoMovieExport.timeline`](https://github.com/samchon/automovie/blob/master/packages/exchange/docs/export.md#hand-the-cut-to-an-editing-application) to write an OpenTimelineIO cut.
