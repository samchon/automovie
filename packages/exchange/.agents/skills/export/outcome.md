# Report the outcome

Return the files with their losses and findings. Withhold files only when nothing usable remains, the source revision no longer matches, export is canceled, an author's limit is exceeded or strict mode requires refusal.

Check the feature, source components, status and destination of each outcome. A bake can remove editability, an approximation changes a value, and an unsupported effect has no destination. Permit each change the delivery accepts, optionally for one exact source path. A permission cannot waive a numeric limit or remove a required feature.

Sampled evidence gives a maximum and a witness. Continuous coverage also needs a proven bound. An unknown residual explains the missing evidence and misses any required numeric budget. Keep screenplay text, editor history and solver state in the original project.

For clip animation, the witness starts with the comparison kind and interpolation law: `declared-curve` compares the declared playback law with encoded playback, `sampled-curve` measures the adaptive evaluator at its test instants, and `observed-curve` gives a larger residual from an additional observation. A single sample supplies all channels. Exchange checks additional observations against the encoded curve and reports a contradiction of the declared law even when a large approximation budget covers the difference. The declared law is written and numeric limits use the full measured residual. A verification sample cannot establish accuracy throughout the interval, so animation findings have `bound: null` and a continuous animation budget is missed. If refinement runs out of samples or time precision, the error remains undecided. Contradictory one-sided values identify an invalid playback law independently.

## glTF and GLB

For each change, report the feature, source path, status, destination and supporting evidence. Report each change without loss permission as a finding.

Measure loss on the value a reader decodes after rounding, quantization or packing. Leave the bound `null` when sampling is the only evidence.

In strict mode, clear loss permissions and refuse at the first stage with a finding.

## OpenTimelineIO

Use `AutoMovieExport.timeline(props)` to write the finished cut as `timeline.otio`, OpenTimelineIO JSON. Pass the delivered cut and frame rate from the render report, the sequence render drew and its editorial markers. For the command, export the same value as `exportTimeline` from a module of its own.

`media: "delivered"` writes each entry's own frames of the one film on a video and an audio track with no transitions or retimes. `media: "shots"` writes each entry's range of its shot's take with handles on one video track and editable transitions and time warps. Each layer of the sequence becomes a video track above the entries, named after the layer. OpenTimelineIO states no opacity, window or outline of a clip, so over `shots` a clip that covers part of the picture is written over all of it and listed in `losses`, with its coverage in the clip metadata.

Give media paths relative to the directory that holds the `.otio` file. A take states the shot second of its first frame, its length and its rate. Set `playbackRate` on a take rendered with the retime already applied. The file states each schema at its newest version. Pass `{ schemas: { Clip: 1 } }` as the second argument for an older reader. A marker keeps the `color` and `comment` that the edit gives it. Pass `marker: (play) => ({ color: "RED", comment: "Too early" })` to state others.

Read `losses` before handing over the file. A fade becomes a custom transition that an application may ignore, a missing take becomes a missing reference, and a take too short for its clip and transition, a boundary between two media frames and a marker outside every clip are listed. A row, rate or path that contradicts the cut is a finding, and the file states what was written in its place. `--strict` refuses a cut with any loss or finding. Grades, dialogue, captions and stems stay outside the file.

List losses in clip order, then marker order. Give each loss its kind, input path and effect on the cut. In strict mode, refuse a cut with any loss or finding.

See the [cut guide](../../../docs/export.md#hand-the-cut-to-an-editing-application) for command examples.
