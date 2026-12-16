# Check a portable delivery

Use `AutoMovieExport.admit` from `@automovie/exchange` to check a proposed glTF or GLB delivery before resolving files or writing bytes. Browser and Node callers use `IAutoMovieExportRequest` and `IAutoMovieExportSource` from `@automovie/interface`. The source keeps the requested generation immutable until disposal.

## Check a staged selection

This example requests rest geometry for two placements. They can share a model while keeping separate transforms. The second placement contributes only its wheel geometry. The profile permits geometry approximation with a sampled position error of at most 0.1 mm.

```ts
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportReport,
  IAutoMovieExportSource,
} from "@automovie/interface";

export function checkSelection(
  source: IAutoMovieExportSource,
  revision: string,
): IAutoMovieExportReport {
  const result = AutoMovieExport.admit({
    source,
    request: {
      type: "selection",
      scene: "garage",
      placements: [
        { id: "first", parts: null },
        { id: "second", parts: ["wheel"] },
      ],
      revision,
      evaluation: { type: "rest" },
      target: {
        format: "glb",
        recipient: "Three 0.187",
        extensions: [],
        influences: 4,
      },
      limits: { captureBytes: 1048576, outputBytes: 67108864, samples: 1024 },
      required: ["geometry"],
      budgets: [
        {
          feature: "geometry",
          metric: "position-m",
          maximum: 0.0001,
          coverage: "sampled",
        },
      ],
      allow: [{ feature: "geometry", loss: "approximated", source: null }],
    },
  });
  if (!result.success) {
    for (const error of result.errors)
      console.error(error.path, error.reason, error.fix);
    return result.value;
  }
  try {
    return result.value.report;
  } finally {
    result.value.dispose();
  }
}
```

The caller owns the returned report. Admission checks the available evidence and records required external asset identities. It produces no files and does not certify future conversions, resource contents or recipient behavior.

Read all findings in order. Exchange checks limits, revision and recipient identifiers, target settings, selection, timing and loss policy before calling `source.acquire`. A refusal at this stage leaves the provider untouched. After acquisition, Exchange checks the captured generation before inspecting its clock, subjects, resources and reported outcomes. A cleanup failure can add another finding after the original refusal.

## Prepare and write

Use the following function with a successful admission. Preparation checks static bindings across all requested shots and channels before it reads morph defaults or samples motion. Check the ordered findings for each affected input. Exchange resolves external resources after conversion decisions pass policy, validates the required bytes and computes the output layout. Inspect the preview before writing. A rejected conversion returns its report and errors without exposing files.

```ts
import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportDelivery,
  IAutoMovieExportResource,
} from "@automovie/interface";

export async function deliver(
  admission: IAutoMovieExportAdmission,
  resolve: (asset: IAutoMovieExportResource) => Promise<Uint8Array | null>,
): Promise<IAutoMovieExportDelivery | null> {
  const plan = await admission.prepare(resolve);
  if (!plan.success) {
    console.error(plan.errors);
    return null;
  }
  try {
    console.log(plan.value.bytes, plan.value.report.outcomes);
    const delivery = plan.value.write();
    if (delivery.success) return delivery.value;
    console.error(delivery.errors);
    return null;
  } finally {
    plan.value.dispose();
  }
}
```

Each stage consumes its input once. Disposing an unused admission or preview releases the generation. Writing releases it automatically. Check `cleanupError` on a completed delivery in case the provider failed to release the captured inputs. Preserve every relative name when moving a glTF file set. GLB carries its resources inside the binary. A production also has a timeline. Keep the report with the project.

## Run the production command

Save this module as `model.ts` inside a production with matching versions of `automovie`, `@automovie/host`, `@automovie/interface` and `@automovie/exchange`. The host executes the module in Node. This example returns a fresh untextured box for each matching request.

```ts
import type {
  IAutoMovieExportModel,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
} from "@automovie/interface";

export const exportRequest: IAutoMovieExportModel = {
  type: "model",
  model: "box",
  revision: "box-v1",
  evaluation: { type: "rest" },
  target: { format: "glb", recipient: "glTF 2.0", extensions: [], influences: 4 },
  limits: { captureBytes: 1024, outputBytes: 65536, samples: 32 },
  required: ["geometry"],
  budgets: [],
  allow: [],
};

export const exportSource: IAutoMovieExportSource = {
  acquire(request: IAutoMovieExportRequest): IAutoMovieExportSource.IGeneration | null {
    if (request.revision !== exportRequest.revision) return null;
    return {
      revision: request.revision,
      basis: "right-handed-y-up",
      metersPerUnit: 1,
      captureBytes: 0,
      models: [{
        id: exportRequest.model,
        name: null,
        origin: "generated",
        skeleton: null,
        body: null,
        asset: null,
        materials: [],
        parts: [{
          id: "solid",
          name: null,
          material: null,
          attachedBone: null,
          transform: null,
          geometry: {
            type: "primitive",
            shape: { type: "box", width: 0.5, height: 0.25, depth: 1 },
          },
        }],
      }],
      scenes: [],
      production: null,
      resources: [],
      clips: [],
      outcomes: [],
      release(): void {},
    };
  },
};
```

Run these commands in the production folder. For external images also export an async `resolveExportResource(asset)` with the same signature as `resolve` in the SDK example.

```powershell
pnpm exec automovie export --module model.ts --strict --preview
pnpm exec automovie export --module model.ts --format glb --out figure --report audit.json
pnpm exec automovie export --module model.ts --format gltf --maximum-bytes 65536 --out parts
```

Choose one output mode. Preview prepares the asset, including resource reads, and prints the report without writing files. With `--out`, choose a new directory under an existing production folder. A successful write also prints the report. Use `--report` with a single JSON filename to include a copy in that directory. The name `timeline.json` is reserved. The complete file set and any requested report share the byte limit.

`--strict` removes every permission in `allow` for that invocation. `--maximum-bytes` can only tighten `limits.outputBytes`. `--format` overrides the container. Choose the subject, clock and recipient capabilities in `exportRequest`.

## Deliver a model at rest

The writer handles generated rest geometry, repeated placements and supported materials. It measures each realized base vertex's world-space displacement after float32 encoding. At matching barycentric coordinates the displacement is a weighted average of the three vertex displacements. The largest vertex error therefore bounds the entire realized triangle. The bound excludes ideal curved surfaces and subsequent deformation.

Each placement can carry a joint hierarchy, rigid attachments and meshes skinned to bones or parts. Choose `target.influences` to match the recipient. Eight slots use two sets of joint and weight attributes. Reducing to four combines duplicate joints, keeps the strongest weights and normalizes the retained set. Inspect the `influences` outcome for discarded weight and coefficient error. A change requires approximation permission. Check the separate `skin` outcome for rounding in inverse bind matrices. Neither coefficient nor matrix precision bounds the displacement of a posed vertex.

To limit displacement from changed weights, request a snapshot or clip and set a sampled `position-m` budget on `influences`. At rest the joint and inverse bind transforms can cancel, so the posed displacement is unknown. For a posed delivery Exchange compares the original and packed coefficients using the same linear blend, surface, inverse binds and pose. The witness identifies the sample and vertex. This measurement covers only the change in coefficients. It gives no guarantee for unobserved poses, future edits or other changes to skinning.

The recipient uses linear blend skinning. Replacing dual-quaternion blending requires separate approximation permission. Post-skin strain and live rig or corrective drivers need explicit omission permission. Editable morph targets carry position and optional normal deltas. Use `generation.morphWeights(modelId, partId, placementId)` to supply one default weight per target in source order. A standalone model receives `null` for the placement ID.

Imported appearances and additional surface layers need further conversion support. Choose a staged scene to include cameras and lights.

## Match the recipient

Supply texture coordinates for every textured surface. Images, samplers and textures have separate identities, so two uses of one image can differ in wrapping or filtering. For scaled or offset UVs, declare `KHR_texture_transform` on the recipient. The current conversion rejects rotated mappings. Normal maps require a representable tangent frame, uniform placement and part scales and untransformed normal map coordinates.

Declare each material extension supported by the recipient in `target.extensions`. Transmission, index of refraction, clearcoat, specular, sheen, anisotropy and volume use their respective `KHR_materials_*` extensions. A volume requires positive transmission and thickness and a consistently wound, closed manifold after conversion. A zero attenuation color channel needs a separate treatment of zero light travel and is refused.

Supply the camera viewport width divided by height as `aspectRatio`. The active camera defaults to the first staged camera. Declare `KHR_lights_punctual` on recipients that support it. Point and spot lights require explicit approximation permission because near-field and cutoff behavior varies between recipients. A spot also needs `target.spotPenumbra` in (0, 1] to choose the transition fraction. A cone whose edges collapse in float32 cannot be delivered this way. Area emitters, environment maps, shadow maps, exposure and tone mapping require independent omission decisions.

## Choose a clock

Select the evaluation on the request and provide a matching generation.

| Subject | Evaluation | Address |
| --- | --- | --- |
| Model | Rest, snapshot or named clips | Model ID |
| Selection | Rest, snapshot or named clips | Scene ID, placement IDs and optional part IDs |
| Scene | Rest, snapshot or named clips | Staged scene ID |
| Production | One frame or a range | Production ID and exact rational output clock |

Snapshots use seconds on a bound evaluation. Clip spans include the terminal sample. Give repeated spans of one clip distinct output names. Production frames count from zero and ranges exclude the end frame. Supply contiguous segments clipped to the requested output interval. A staged node with both pose and motion needs one binding removed, even when a viewer would prefer motion. Keep camera, light and placement IDs unique across the same scene, including generated joint addresses.

For timed delivery, supply the bound clip's `channels` and `sample(seconds, side)`. Resolve constraints, attachments and retiming before exposing the final local translations, rotations, scales or morph weights. Use structured paths from the report to address the selected hierarchy. A rigid joint accepts translation and rotation. Use the weighted helper's separate `stretch` path for scale so rigid descendants keep their frame. A snapshot writes the evaluated pose directly on nodes and needs permission to bake `animation`.

Declare every change of law and mandatory verification time in the channel's `times`. At each such time and at the clipped endpoints, return the actual value for `at` and the corresponding one-sided limits for `before` and `after`. Use the exact supplied second for all three. For a clip with `n` distinct boundaries including both endpoints, reserve `3n - 2` evaluations for these checks. A [posed comparison of changed influences](#deliver-a-model-at-rest) also checks each intervening midpoint, adding `n - 1` evaluations. Adaptive channels can reuse those samples. Cubic derivatives and further refinement also consume `limits.samples`. One snapshot costs one evaluation. All occurrences share the limit.

| Interpolation | Source guarantee |
| --- | --- |
| `LINEAR` | Interpolate vectors linearly and rotations along the shortest spherical arc. Add an intermediate orientation for a half-turn or if float32 rounding changes which arc is shortest. |
| `STEP` | Hold each value up to the next key. The value at a jump owns the right side. Jump times must survive float32 encoding exactly. |
| `CUBICSPLINE` | Supply nonrotation Hermite channels with incoming and outgoing derivatives per clip second after retiming. Times, values and rates must survive float32 encoding exactly. |
| `sampled` | Give a continuous evaluator, a sampled animation budget for each local metric and permission to bake. Sampled error cannot certify the whole interval. |

At a half-turn two spherical arcs are equally short. Exchange compares the sign of the unit quaternion dot product before and after rounding the components to float32. It refuses zero and a sign change. The dot product itself uses JavaScript number precision. A reader that rounds each product or accumulates in another order can still choose a different arc near zero. Supply a key on the intended path and inspect intermediate orientations in the recipient.

## Deliver a hard-cut production

Use `AutoMovieRenderExport.prepareProduction` from `@automovie/render` with a prepared timeline and an evaluator that can advance inherited state from the film opening. Bind each occurrence at its original opening before trimming the requested range. Declare a held stage explicitly. Gaps, overlaps, changes in topology within a shot and transitions between simultaneous layers are unsupported.

Exchange writes `shot-{origin}/scene.glb` or `shot-{origin}/scene.gltf` and its resources for each occurrence. The origin is the original opening frame, so repeated uses of a shot have distinct paths. Read `timeline.json` for the rational frame rate, half-open frame intervals, selected camera and local sample times. The last pose holds through the final displayed frame. An unchanged STEP channel may omit a redundant terminal key when its time would round. The manifest still determines the duration. A real jump at that instant requires an exact time. A standard glTF reader opens one shot at a time. An application must read the timeline to play the cuts.

For a frame `k` within the occurrence, compute `fps = numerator / denominator`. The original opening frame has local time zero. At later frames use `k / fps - outputStartSeconds` if the editor supplied the original opening in seconds, otherwise use `(k - origin) / fps`. Preserve that order of operations at cuts. For a trimmed shot, subtract its recorded `begin` from local time to seek the exported animation. The bound evaluator has already applied source trimming and speed.

Check the recipient's own frame mapping. The Blender 5.2.6 glTF node importer places keys at `seconds * fps * fps_base`, while Blender playback uses `seconds * fps / fps_base`. For this import path use a scene with `fps_base = 1` or multiply the affected imported key time offsets from zero by `1 / (fps_base * fps_base)`. Recheck key times and poses before relying on synchronization. Verify other importers and animation paths separately.

## Supply a generation

Acquire an immutable lease or transfer detached data synchronously. The opaque revision must change when geometry, topology, pose, bound evaluation, frame clock, resolved detail or resource identity changes. A model ID alone cannot identify those inputs. Pair edited geometry with its matching rest data and pose. An editor that cannot isolate the generation must return `null`. Implement `generation.release` to free the pinned inputs. Exchange calls it on refusal after acquisition, on disposal or after writing.

Supply admitted model and scene records. For project resources provide the approved media type, positive byte length, redistribution decision and SHA-256 digest. Use PNG or JPEG project textures with straight alpha and UV coordinate `v = 0` at the first file row. Declare the matching media type and set `texture` to `{ row: "first", premultiplied: false }`. Embedded PNGs and project resources must use distinct IDs. Repeated embedded IDs must identify the same data. Protect reports as project data because they contain source identifiers.

## Read loss decisions

Check the feature, source components, status and destination of each outcome. A bake can remove editability. An approximation changes a value. An unsupported effect has no destination. Permit each change explicitly, optionally for one exact source path. A permission cannot waive a numeric limit or remove a required feature. For example, fog and participating media require explicit omission permission.

Sampled evidence gives a maximum and a witness. Continuous coverage also needs a proven bound. An unknown residual explains the missing evidence and fails any required numeric budget. Keep screenplay text, editor history and solver state in the original project.

For clip animation the witness starts with the kind of comparison and the interpolation law.

| Witness | Meaning |
| --- | --- |
| `declared-curve` | The declared playback law was compared with encoded playback. |
| `sampled-curve` | The adaptive evaluator was measured at its own test instants. |
| `observed-curve` | An additional observation gave a larger residual, for example at another joint's key or a skinned surface's midpoint. |

A single sample supplies all channels. Exchange checks additional observations against the encoded curve and rejects a contradiction of the declared law even if a large approximation budget would cover the difference. Numeric limits use the full measured residual. A verification sample cannot establish accuracy throughout the interval. These animation findings have `bound: null`, so a continuous animation budget fails. If refinement runs out of samples or time precision, the error remains unresolved. Contradictory one-sided values identify an invalid playback law independently.
