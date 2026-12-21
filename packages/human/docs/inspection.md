# Human inspection selectors

Inspect the body in the checkout with the [commands](#commands). Use [capture request keys](../../render/docs/capture-requests.md) to select, frame and mark parts.

## Commands

The checkout's realistic-skin subject module is `src/executable/subjects.ts`. From `packages/human`, run `pnpm inspect --subject f1` to open it in the inspector. The F1 source is a checkout-only visual debugging subject. The published Human package excludes the capture entry and fitted source. For stills, install Chromium once from the checkout root with `pnpm exec playwright-core install chromium-headless-shell`. For the rigid polygon figure, use the separate [polygon-man module](#inspecting-the-polygon-man) (`src/executable/polygonSubjects.ts`) via `pnpm inspect:polygon` or `pnpm capture:polygon`.

Capture builds the full mesh before drawing. From `packages/human`, give it a ten-minute per-call budget.

```powershell
pnpm capture --subject f1 --at 0 --timeout-ms 600000
```

## Following a skeletal edit

Keep `f1` as the reference. Inspect our authored F1 conics under `f1-registered@inputs` before joining, the resulting neutral mesh under `f1-registered` and the bound skin under `f1-registered@body-matrix`. Use the clay pass without garments. The native placement drives the sections. The shared rig uses those same placements and estimates the unmeasured spine, clavicle and distal toe pivots. Treat those estimates as construction choices.

Repeat the same views with [a 255 mm forearm](forearm-edit.json). The elbow and feet should stay in place. Follow the wrist, fingers and section planes together. Compare the outline, joint transitions and pose against the reference.

```powershell
pnpm capture --subject f1-registered@inputs --props docs/forearm-edit.json --at 0 --passes clay --views 'front@ortho;side@ortho;back@ortho' --timeout-ms 900000
```

To change the material around an unchanged bone, pass `{"sections":{"arm":{"wrist":{"depth":32}}}}` in a props file. The `depth` and `breadth` values are full distances in millimetres along the section's local axes. Use the [native station names](../../interface/src/human/construction/IAutoMovieHumanNativeFields.ts) under `wall`, `roots`, `arm`, `leg` or `extremities`. Omitted axes keep the original calipers.

To isolate a finger join, compare `f-average@hand-sources` and `f-average@hand-joined` with the same camera. Repeat with `m-average`. The source view accepts the `curve/section` mark.

## Comparing poses and expressions

Use the same prepared skin for the whole-body, face and dialogue views. Check the archive identity before comparing them. The pre-contact subject has a different identity because it disables contact projection.

| Subject | What to inspect |
| --- | --- |
| `f1@body-matrix` and `f1@body-closeups` | Joint sweeps and compound poses in ten whole-body views and the moving regions' close-ups |
| `f1@expression-matrix` | The original five views of neutral, each full-strength channel, remaining undriven targets and presets, followed by half-strength channels, blink levels, wide eyes, squint and combinations of emotion, gaze and blink. The whole-body views follow the face views. |
| `f1@mouth-matrix` | Five requested jaw openings, protrusion, both lateral excursions and the signed tongue controls. Compare independent lip closure at half and full opening. Labels give requested millimetres. Measure actual travel separately because a channel can saturate. |
| `f1@tongue-matrix` | The tongue blade from the front and above at `jawOpen` 0.8 |
| `f1@combined-matrix` | A smiling squat, open jaw with chin down, blink with head tilt and the same dialogue with one arm across the chest or overhead. The hand reaches for the opposite chest using the contact subject's palm fit. Follow each phrase at 24 fps within one camera. |
| `f1@contact-matrix-before` and `f1@contact-matrix` | The original inspection views followed by all remaining whole-body views. Group findings by pose and region pair. Adjacent views of one placement share a cost key. |
| `f-average@hair-matrix` and `m-average@hair-matrix` | Cuts, lengths, curls, hairlines, dyes, brows and a turning, blinking head on a figure generated from parameters alone |
| `f-average@lash-matrix` and `m-average@lash-matrix` | Lash lengths, dyes and both representations through blinking, gaze and a turned head. Each still logs `human.lash.measure` with the attachment gap and the lid and globe crossings. |
| `f-average@dressed` and `m-average@dressed` | The delivered skin, hair, brows, lashes and garment in the report's poses |

A generated figure prepares its full skin in the page on every run and logs the delivered archive's bytes against the 15 MiB limit in its `delivery` stage. List every second to inspect in one `--at`. To draw another person, pass `--props` a JSON file with its Human parameters under `human` and select `human@dressed`, `human@hair-matrix` or `human@lash-matrix`.

For the earlier rig, compare `f1@pose-matrix-corrective` with `f1@pose-matrix-lbs` to isolate linear blending and with `f1@pose-matrix-nocorrective` to isolate the corrective targets. The current `f1@pose-matrix` and `f1@pose-closeups` use the driven body rig.

## Inspecting speech

`f1@body-matrix` keeps the original combinations and joint sweep first. Pelvis rotations and isolated motions of the paired left joints follow them. Each side uses its own limits. The original forward reach keeps its joint inputs under `arm-forward-adducted`. The final `arm-across-chest` uses the right hand fitted to the opposite shoulder, matching the contact and dialogue views. The regional subject keeps the original moving views, neutral and oblique cameras first. It then adds the new motions and the left limb close-ups. A group such as `left-hand` follows the left hand even when the other arm moves at the same time.

`f1@viseme-matrix` runs at 24 fps. Frames 0–59 show `sil` and the fourteen spoken visemes. Each appears from the front, front-right, right and below, in that order. Frames 60–107 show the two-second coarticulated phrase. Frames 108–111 show the jaw at its opening limit from the same four views.

Frames 112–255 repeat the phrase from the front-right, right and below. The ten whole-body cameras then show each isolated viseme, every phrase frame and the maximum opening. Each camera holds for an uninterrupted phrase.

Inspect `human.viseme` on the front stills for tongue containment, distance from the intended contact and lip separation on `PP`.

## Reusing a prepared skin

Posed subjects share a prepared skin when the specimen parameters, construction settings and capture chords match. The archive identity digests that preparation specification before any mesh realization, so a hit skips construction and assembly as well as skin preparation. The CLI stores each archive in `node_modules/.cache/automovie/human-skin/v<version>/<sha256-hex>` under the package root. The limit is one GiB per archive. Read only local archives you trust. The SHA-256 trailer detects accidental damage.

The bare `f1` subject displays the static construction. To measure reuse, run the same posed capture twice from `packages/human`.

```powershell
pnpm capture --subject f1@contact-matrix --at 0 --timeout-ms 1200000
```

Read the `human.skin.cache` line on standard error or in the inspector's browser console. A `stored` run prepares once in the page and reports `realizeCalls` 1; `stored after <cause>` records why the host could not prepare first. A `hit` reports zero `realizeCalls`, `prepareCalls` and `prepareMs` because neither realization nor preparation ran in the page; `prepared: host` reports the same zeros after the host's preparation child built and published the archive outside Chromium. Both report `hashMs`, archive `bytes` and `totalMs` from hashing through loading or saving. A refused archive triggers fresh preparation.

If the final line is missing, check the last `human.skin.stage` entry. Each cache phase reports elapsed milliseconds at its start. During preparation each completed stage reports its own duration in milliseconds.

Compare runs with the same `identity`. In the contact capture, also inspect `human.self-contact.cost` for the instance's `bindPreparations`, `anatomyGenerations` and `poseUpdates`.

To inspect an archive with a safetensors reader, verify the last 32 bytes against the SHA-256 digest of the preceding bytes and pass only those preceding bytes to the reader. The header metadata gives the version, identity and serialized skin description. Each tensor name in the description points to one typed array. Preparation quantizes once: skin weights and morph deltas become float32 arrays, bone indices uint16, contact vertex regions int8, and the base attribute values round to single precision in place while keeping their plain-array contract. Tensor payloads begin at aligned offsets, and decoding views them inside the owned buffer copy instead of copying them again.

Use `AutoMovieHumanPreparedSkin.decode` to inspect the original triangle and morph indices. A `u32-deltas` tensor stores a DEFLATE stream of four byte planes. Reassemble the planes from low to high, then sum successive differences modulo 2³² starting at zero. Use the field's `count` for the index count and the tensor's shape for the compressed byte count.

When a change alters preparation output or its encoding, bump `PREPARED_SKIN_VERSION` and record the new synthetic archive digest in `encodeHumanSkin.test.ts`.

## Subject and part paths

Use `f1` for the default person or `<person>@<pose>` when the subject defines another pose.

| Path | What it selects |
| --- | --- |
| `f1` | The whole person |
| `f1/body` | The sewn skin, including its joined limbs, digits, ears and nose |
| `f1/<family>` | A family's construction curves, and its surface when it has a separate piece |
| `f1/<family>.mirror` | The reflected family's curves or piece |
| `f1/<family>/section/<k>` | Section ring at authored knot `k` |
| `f1/<family>/guide/<q>` | Guide rail at quarter phase `q` from 0 to 3 |
| `f1/<family>/axis` | The line through the ring centres |
| `f1/probe/<name>` | A probe such as `legs` or `finger.index-middle.mirror` |

Use `--marks "curve/*"` to draw section rings, guide rails and axes. Add `--surface 0` for curves alone. The skin is a single piece, so use the family's curves to frame a close-up with `@focus`.

## Probe marks

Use `--marks "probe/*"` to see points the generator sampled in open spaces such as the gaps between fingers or legs. Read the mark kind before interpreting a point.

| Mark | Meaning |
| --- | --- |
| `probe/empty` | The sampled point lies outside the skin |
| `probe/filled` | The point lies inside or on the skin |
| `probe/outside-hull` | The point is outside the source families' convex hull |

A probe the generator could not place is listed with its reason and has no mark.

## Inspecting the polygon man

Verify the rigid polygon figure apart from the continuous skin using `src/executable/polygonSubjects.ts` (`pnpm inspect:polygon` / `pnpm capture:polygon` from `packages/human`), keeping `src/executable/subjects.ts` dedicated to realistic skin without duplicating subject exports.

| Subject | Description |
| --- | --- |
| `polygon-m-average`, `polygon-f-average` | Synthetic ANSUR-1988 average parameters (`parameters`) |
| `polygon-m-average-long-arm-params` | Synthetic `m-average` with lengthened arm parameters (`+100 mm` upper arm, `+80 mm` forearm) |
| `polygon-synthetic-bones-nominal` | Synthetic explicit `bones.T` + parent-relative `foot` calipers matching `m-average` |
| `polygon-synthetic-bones-long-left-arm` | Synthetic `bones.T` with `+120 mm` `leftUpperArm` and `+80 mm` `leftLowerArm` |
| `polygon-synthetic-bones-long-legs` | Synthetic `bones.T` with `+100 mm` `leftUpperLeg` and `rightUpperLeg` |

Pass `--props` with `{ "human": ... }` or `{ "parameters": ... }` to inspect a custom `polygon-custom` subject. Five articulated instants are exposed (`0`: `t-pose`, `1`: `arms-bent`, `2`: `stride-squat`, `3`: `asymmetric-reach`, `4`: `hand-foot-articulation`) across fixed whole-body views (`body/front`, `body/side`, `body/left`, `body/back`, `body/three-quarter`, `comparison/left-arm`) and joint-tracking close-ups (`joint/hips-pelvis`, `joint/left-shoulder`, `joint/left-elbow`, `joint/left-wrist`, `joint/left-knee`, `joint/left-ankle`, `joint/neck-head`). Overlay the shared skeleton with `--marks "bone,bone/tip,joint,polygon/pivot-error" --xray 1`.

```powershell
pnpm capture:polygon --subject polygon-m-average --at "0,1,2" --views "body/front;body/side;body/back;joint/hips-pelvis;joint/left-ankle" --marks "bone,bone/tip,joint,polygon/pivot-error" --xray 1 --out media/capture/polygon-verified/example --timeout-ms 600000
```
