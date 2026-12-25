# `@automovie/exchange`

Decode glTF, GLB and VRM models, GLB, VRMA and BVH motion, MIDI and MusicXML scores, WAVE audio, PPM images and TrueType fonts. Export generated models, selections or scenes to glTF or GLB with supported rigs, morphs and bound animation. A hard-cut production yields one document per selected shot occurrence and a timeline. Write a finished cut as an OpenTimelineIO file for an editing application. Your application owns file and network access.

## Install

- With the `automovie` catalog, add `@automovie/exchange` to that catalog in `pnpm-workspace.yaml` at the matching SDK version. Use `"@automovie/exchange": "catalog:automovie"` in each consuming production's `dependencies`. Run `pnpm install` from the workspace root.
- Without a catalog, use the matching SDK release in the consuming project's `dependencies` and run `pnpm install`.

## Decode WAVE audio

Pass the file bytes and the output sample rate in hertz. `decodeAsset` returns mono samples. It keeps a single channel and averages the front left and right. For any other speakers, pass `matrix`, one row with a weight for each channel. Without it, unknown speakers are averaged. `findings` tells that and every part of the file that breaks the format, with how it was read instead.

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

Both read every channel count, whole numbers of up to 32 bits, 32-bit and 64-bit floats, and RF64 and BW64 files. `decodeSound` keeps the channels apart and names their speakers. Pass `matrix` to mix them, one row of weights for each output.

`admitRecording` checks a spoken line against its text and sound file. Its receipt states the line, the text, the rate, the length and the digest of the file, and may add phonemes and an origin. An actor's recording and a generated voice pass the same check. `admitReceipt` reads the receipts of generated lines that carry their generator's fields. Both return the sound even where it differs from its receipt. Check `findings` for each difference before you use it.

## Import motion

Read a file and prepare a take once for every body that performs it. The body may be of any kind, and one file may hold several. `readGltf` and `readVrma` need no options. A BVH file states neither its unit nor its facing, so `readBvh` asks for both.

```ts
import { AutoMovieIngestMotion } from "@automovie/exchange";
import type { IAutoMovieMotionImport } from "@automovie/interface";

export function readTake(bytes: Uint8Array): IAutoMovieMotionImport.IPrepared {
  const source: IAutoMovieMotionImport = AutoMovieIngestMotion.readGltf(bytes);
  return AutoMovieIngestMotion.prepare({ source, take: source.takes[0]!.id });
}
```

Pass `clip` and `links` of the result to `AutoMovieKinematicsClipFitting.fit` from `@automovie/kinematics` with a rig and an `IAutoMovieClipMap`. The map says which node stands for which link, how the file lies in the scene, and what touches what. The fit returns statements for a staging, and its report lists every track that no entry of the map takes over.

`declared` proposes entries for the map: the bones, expressions and gaze that a VRMA file names. For other files `AutoMovieIngestJoints.propose` reads the names of the nodes by the conventions of a rig. Confirm both before you use them.

`source.reading.findings` lists what the reader had to change or leave out, such as a rotation that was not a unit quaternion. Pass `file` to pin the path, digest and size of the source. `findings` of the result tells when other bytes were read. `receipt.key` is a digest of the links and tracks, so it changes only when the motion of the file does.

Convert FBX to GLB first with an offline converter. Record the original file, converter, stack, interval, unit and losses in `file.conversion`.

## Inspect a model

`AutoMovieIngestGltf.inspect(bytes)` reads any glTF, GLB or VRM file, whatever body it shows. It returns the nodes, skins, declared joint maps and takes, and lists in `findings` what may not serve your use. Pass `resolveResource` when the file refers to external buffers or images.

Match the nodes to the joints of your rig with `AutoMovieIngestJoints`. `bind` takes the pairs of names that you state and reports the missing and ambiguous ones. `propose` reads the naming conventions of a rig and returns pairs to confirm. `humanoid` is the rig of the human body. Declare your own joints and conventions for any other body.

For a document that glTF Transform has already parsed, `AutoMovieIngestDocument.skeletons` returns the rest and bind of every joint in every skin.

## Read a score

`AutoMovieIngestMidi.decode(bytes)` returns one score for each piece in the file, and `AutoMovieIngestMusicXml.decode(text)` returns the score of an uncompressed document. A score keeps the notes as written. Its `played` list gives the bars in performance order, with repeats and jumps taken. Check `unsupported` for what was not interpreted, and `findings` for what breaks the format and how it was read instead.

A meter such as 6/4 may have two beats or six. The score marks it `ambiguous` and reads it as six until you pass `grouping`.

The `read` functions return only the sounded MIDI keys and report the rest in `unsupported` and `findings`. They play out grace notes and ornaments: by what the file states about their time and steps, and otherwise by convention. `unsupported` lists each one read by convention, so that you can place its notes yourself.

## Read pictures and fonts

`AutoMovieIngestPpmImage.decodeAll` reads every image of a binary PPM file at its stored depth. `decode` reads a single 8-bit image. Both need the transfer convention and size limits.

`AutoMovieIngestFont.decode` returns the outlines, metrics and kerning of a TrueType font. Pass `languages` to choose the language of its names, and `script` and `language` to choose its kerning. `font.names.all` lists every name in every language, `chooseName` picks one of them later, and `names` reads them without decoding the font. `font.findings` tells what breaks the format and how it was read instead. A glyph whose outline cannot be read is empty.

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

## Upgrade

These changes ask for an edit in code that was written against an earlier version:

- `AutoMovieIngestMotion.prepare` returns the take and the tree of the file for `AutoMovieKinematicsClipFitting.fit`, in place of a human skeleton with its motion. Drop `mapping`, `skeleton`, `motionId`, `tolerance` and `sampleRate`, and state the map in the call of the fit.
- `mapping`, `expressions` and `lookAt` of a read motion are `declared.pairs`, `declared.channels` and `declared.gaze`. No reader proposes a bone by its name. Call `AutoMovieIngestJoints.propose` for that.
- `AutoMovieIngestExternalModel` is gone with its profiles, because a file is read the same way whatever body it shows and whatever it shall serve. `AutoMovieIngestGltf.inspect` replaces `inspectBytes`: its `mappings` and `AutoMovieIngestJoints.propose` give the joints that `humanoidBones` held, and its `nodes` and `takes` what `motion` held. `AutoMovieIngestMotion.readGltf` and `prepare` replace `adoptMotion`, with `AutoMovieIngestMotion.ownMap` for a take on its own model. `AutoMovieIngestJoints.resolver` replaces `boneResolver`.
- An imported model states its levels and files alone. Drop `profile` and `humanoidBones` from `imported` and from each of its levels.
- `IAutoMovieMotionImport.IReading` has no `version`. Compare `receipt.key` to learn whether an imported motion changed.
- `readGltf` and `readVrma` report what they repair or leave out in `source.reading.findings`, where they used to refuse the file. Check that list if your code relied on the error.
- The readers of fonts, scores, sounds, pictures, looks, models and motion take a part that breaks its format out of the result, or read it in a stated way, and list it in `findings`. They used to throw. Check `findings` where your code caught that error.
- `admitReceipt` and `admitRecording` return a sound that differs from its receipt, with each difference in `findings`.
- The source format of a WAVE file may be of any encoding, channel count and speaker layout. Code that took it for 16-bit PCM in one or two channels must test its fields.
- `AutoMovieIngestMusicXml.read` returns the notes of grace notes and ornaments, which it used to leave out, and `division` is then at least 960. Use `decode` for the notes as written.
- A timeline has a video track for each layer of the sequence, between the entries and the sound. Find the sound by the `kind` of a track and not by its position.
- `AutoMovieExport.captureShape` takes the edited rig whole, as `frame.rig`, in place of `restTransforms`. The captured shape has no `restFrames`. Read the joints of an export from `rig` of its model, whose links and joints carry ids of your own choice, and find a link or a joint in a report by that id.
- A joint of an exported model takes no scale. State a change of size in the mesh, or as a shape of it.
- A surface whose mesh changes its triangles in time is written as several meshes that switch. The first keeps the id of the surface, and the next ones are named `<id>#2`, `<id>#3` and so on.
- `IAutoMovieExportTimeline` has no `schema`, which decided nothing. Leave it out.

These changes need no edit:

- `garmentSurfaces` takes the seconds of the record when you pass none.
