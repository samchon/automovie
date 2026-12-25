# Check a portable delivery

Use `AutoMovieExport.admit` from `@automovie/exchange` to check a proposed glTF or GLB delivery before resolving files or writing bytes. Browser and Node callers use `IAutoMovieExportRequest` and `IAutoMovieExportSource` from `@automovie/interface`. The source keeps the requested generation immutable until disposal.

## Write one model

Use `AutoMovieExport.model` to state the request and the source of a model from the model itself, and `AutoMovieExport.write` to write the files in one call.

```ts
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportFile,
  IAutoMovieExportSource,
  IAutoMovieModel,
} from "@automovie/interface";

export async function writeModel(
  model: IAutoMovieModel,
  clips: readonly IAutoMovieExportSource.IClip[],
): Promise<readonly IAutoMovieExportFile[]> {
  const result = await AutoMovieExport.write(
    AutoMovieExport.model({ model, clips, format: "glb", recipient: "Three 0.187" }),
  );
  for (const warning of result.warnings ?? [])
    console.warn(warning.path, warning.reason, warning.fix);
  if (!result.success) throw new Error(JSON.stringify(result.errors));
  return result.value.files;
}
```

The request follows from the model. It requires every feature the model has and sets no limit of size. The skin stays within 0.5 mm of the source. State another distance as `request: { surfaceTolerance }`, and any other field of the request in the same place.

`surfaceTolerance` is one bound for all sampled channels of a clip. Exchange measures how far each joint carries the surface, divides the bound between the channels and places keys until each keeps its share. Joints near the root get the smallest errors, since they carry the most. The shares are listed in the `budgets` of the report. They hold for links that keep the length they have at rest.

[Compare recipient formats](#compare-recipient-formats) before choosing a container, weight limit or external conversion.

## Write a staged performance

Use `AutoMovieRenderExport.writePerformance` from `@automovie/render` to write all bodies of a compiled staging into one file. It draws each model as the picture does and reads the links from it, so people, animals, vehicles, machines and what they hold are stated alike.

```ts
import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieExportFile,
  IAutoMovieModelDeclaration,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import { AutoMovieRenderExport } from "@automovie/render";

export async function writeTake(
  compiler: AutoMovieCompiler,
  motion: IAutoMovieStagedMotion,
  declarations: readonly IAutoMovieModelDeclaration[],
): Promise<readonly IAutoMovieExportFile[]> {
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  if (!player.success) throw new Error(JSON.stringify(player.errors));
  const subjects = declarations.map((declaration) => {
    const model = compiler.model.product(declaration, { type: "scene" });
    const joints = compiler.model.product(declaration, { type: "joints" });
    if (!model.success || !joints.success) throw new Error(declaration.id);
    return { body: declaration.id, model: model.value, joints: joints.value };
  });
  const result = await AutoMovieRenderExport.writePerformance({
    id: "take",
    motion,
    read: (second, side) => player.value.read({ second, side }),
    subjects,
    format: "glb",
    recipient: "Three 0.187",
  });
  for (const warning of result.warnings ?? [])
    console.warn(warning.path, warning.reason, warning.fix);
  if (!result.success) throw new Error(JSON.stringify(result.errors));
  return result.value.files;
}
```

Name the body of the motion and the model that shows it in each subject. For a person, take the model from the human product that you draw. Every subject becomes a placement of the scene `id`, and the one clip `id` moves them all. A held thing is a body of its own and follows its holder, and a body that comes or goes is hidden by a scale of zero.

The clip has a key at every second in which the law of the motion can change, such as a declared moment or the end of a contact. Between them it stays within `surfaceTolerance`. State further seconds in `times` and a part of the motion in `interval`. Put cameras, lights and placements that no body moves into `scene`, their models into `models`, and the clip of `prepareOptics` into `additional`.

The `warnings` name what the file cannot hold: numbers of a material or a light that change, contents that pour, loose parts, dents, waves and matter that lies over a body. These stay as the model has them at rest. `AutoMovieRenderExport.performance` takes the same and returns the request and the source, to export from a [module of the command](#run-the-production-command) or to check first.

For a scene whose clips you make yourself, use `AutoMovieExport.scene`, which states the request and the source of a scene as `AutoMovieExport.model` does of a model.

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
      limits: { captureBytes: 1048576, outputBytes: 67108864 },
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
    for (const warning of result.warnings ?? [])
      console.warn(warning.path, warning.reason, warning.fix);
    return result.value.report;
  } finally {
    result.value.dispose();
  }
}
```

The caller owns the returned report. Admission checks the available evidence and records required external asset identities. It produces no files and does not certify future conversions, resource contents or recipient behavior.

Exchange writes the file and names what is wrong with it. A successful result carries its findings in `warnings`, in the order they were found, each with the failed condition and what the file holds in its place. A missing permission, a missed budget and a required feature that the file lacks are such findings, and the file is written with them. So are inputs that cannot be used as they stand:

| Input | The file |
| --- | --- |
| An unknown placement, part or clip, or a record whose identifier repeats | Goes without it |
| A request past the end of a clip or production | Ends there |
| A scene without a usable `aspectRatio` | Is framed for 16 to 9 |
| A spot light without a usable `spotPenumbra` | Fades over 0.01 of the cone |
| A sampled channel without a budget or a `surfaceTolerance` | Keeps 0.001 of the channel's unit, 1/255 for a color and 1 for an intensity |

A result fails only where no file can come of the request: an exceeded byte or sample limit, another revision, a cancellation, or nothing left to write. Exchange checks the request before calling `source.acquire`, so a request that fails by itself leaves the provider untouched. A cleanup failure can add another finding after the first failure.

## Prepare and write

Use the following function with a successful admission. Preparation checks static bindings across all requested shots and channels before it reads morph defaults or samples motion. Check the ordered findings for each affected input. Exchange resolves external resources after the conversion decisions, compares their bytes with the admitted digest and computes the output layout. An image that is unavailable or changed is left out of its material. Inspect the preview before writing. A failed conversion returns its report and errors without exposing files.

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
    console.log(plan.value.bytes, plan.value.report.outcomes, plan.warnings);
    const delivery = plan.value.write();
    if (delivery.success) {
      console.log(delivery.warnings);
      return delivery.value;
    }
    console.error(delivery.errors);
    return null;
  } finally {
    plan.value.dispose();
  }
}
```

Each stage tells only the findings that no earlier one has told, and consumes its input once. Disposing an unused admission or preview releases the generation. Writing releases it automatically. Check `cleanupError` on a completed delivery in case the provider failed to release the captured inputs. Preserve every relative name when moving a glTF file set. GLB carries its resources inside the binary. A production also has a timeline. Keep the report with the project.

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
  limits: { captureBytes: 1024, outputBytes: 65536 },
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

Choose one output mode. Preview prepares the asset, including resource reads, and prints the report without writing files. With `--out`, choose a new directory under an existing production folder. A successful write also prints the report. The report lists the findings of all stages under `findings`, and the command still exits with 0. Use `--report` with a single JSON filename to include a copy in that directory. The report cannot have the name of a delivered file, in any letter case. The complete file set and any requested report share the byte limit.

`--strict` removes every permission in `allow` for that invocation and refuses the delivery at its first stage with a finding. `--maximum-bytes` can only tighten `limits.outputBytes`. `--format` selects another format of the module. A name that the module cannot be written in is refused with the list of those it can. Choose the subject, clock and recipient capabilities in `exportRequest`.

### Write a format of your own

Export an `exportWriter` from the module to deliver a format that Exchange does not write, such as the exchange file of one tool. It needs a `format` name, the `suffixes` of its files and `admit`, which reads any value of the module. The command then handles preview, report, byte limit, interruption and publication as for every other format.

```ts
import type { AutoMovieExport } from "@automovie/exchange";

const POINTS: readonly (readonly number[])[] = [[0, 0, 0], [1, 0, 0]];

export const exportWriter: AutoMovieExport.IWriter = {
  format: "points",
  suffixes: [".xyz"],
  admit() {
    const bytes = new TextEncoder().encode(POINTS.map((point) => point.join(" ")).join("\n"));
    return {
      success: true,
      value: {
        dispose() {},
        prepare: async () => ({
          success: true,
          value: {
            report: { points: POINTS.length },
            bytes: bytes.length,
            write: () => ({
              success: true,
              value: { files: [{ name: "scene.xyz", mimeType: "application/octet-stream", bytes }] },
            }),
            dispose() {},
          },
        }),
      },
    };
  },
};
```

The command takes the module's own writer unless `--format` names another. A module can export `exportSource` and `exportRequest` beside it, and `admit` receives the module and the options. Return the findings as `warnings` beside the value, and as the errors of a failure when `options.strict` is set. A name equal to a common format replaces it.

## Deliver a model at rest

The writer handles generated rest geometry, repeated placements and supported materials. It measures each realized base vertex's world-space displacement after float32 encoding. At matching barycentric coordinates the displacement is a weighted average of the three vertex displacements. The largest vertex error therefore bounds the entire realized triangle. The bound excludes ideal curved surfaces and subsequent deformation.

A mesh without normals receives the area-weighted normals that Three.js r187 `BufferGeometry.computeVertexNormals` gives its encoded float32 positions, which Render also draws. A vertex that no triangle uses receives +Z. A used vertex whose summed direction vanishes or overflows also receives +Z, with a finding. Authored normals are scaled to unit length, and the `normal-component` evidence reports the change. One without a direction is derived from the faces, with a finding.

Each placement can carry a joint hierarchy, rigid attachments and meshes skinned to bones or parts. Choose `target.influences`, any whole number from one, to match the recipient. Each set of joint and weight attributes holds four slots, and the file has as many sets as its fullest vertex needs. Reducing to four combines duplicate joints, keeps the strongest weights and normalizes the retained set. Inspect the `influences` outcome for discarded weight and coefficient error. A change without approximation permission is a finding. Check the separate `skin` outcome for rounding in inverse bind matrices. Neither coefficient nor matrix precision bounds the displacement of a posed vertex.

To limit displacement from changed weights, request a snapshot or clip and set a sampled `position-m` budget on `influences`. At rest the joint and inverse bind transforms can cancel, so the posed displacement is unknown. For a posed delivery Exchange compares the original and packed coefficients using the same linear blend, surface, inverse binds and pose. The witness identifies the sample and vertex. This measurement covers only the change in coefficients. It gives no guarantee for unobserved poses, future edits or other changes to skinning.

The recipient uses linear blend skinning. Replacing dual-quaternion blending is an approximation of its own. Post-skin strain, the folds of a skin and live rig drivers are omitted, so a deep bend lies as the blend alone leaves it. State `{ feature: "correctives", loss: "unsupported", source: null }` in `allow` to accept that without a finding. Editable morph targets carry position and optional normal deltas. Use `generation.morphWeights(modelId, partId, placementId)` to supply one default weight per target in source order. A standalone model receives `null` for the placement ID.

Exchange writes these defaults as the `weights` of each placement's glTF node and leaves `mesh.weights` unset, so placements of one mesh keep their own defaults. A recipient that ignores node weights shows every target at zero. The [Godot 4.8 glTF importer](https://github.com/godotengine/godot/blob/6b1d9928daae3867beddb1110a99468b4b09cf34/modules/gltf/gltf_document.cpp#L1961-L1976) reads only `mesh.weights` and applies no default to the imported `MeshInstance3D`. After such an import, read each mesh node's `weights` from the delivered file and call `set_blend_shape_value(index, weight)` on the instance created for that node. Godot creates blend shapes in glTF target order.

Imported appearances need further conversion support. Choose a staged scene to include cameras and lights.

### Export recorded surfaces

Call `AutoMovieExport.surfaces({ model, revision, surfaces, second, clip })` to export a flag, a curtain, water or any other surface that a producer has recorded in world metres. Each surface gives its ID, whole material, interval, recorded seconds and a `sample` function. Pass the result to `AutoMovieExport.admit` as the source.

- With `evaluation: { type: "rest" }` the file holds the surfaces at `second`. A surface with more recorded seconds then loses its motion. The grant `{ feature: "animation", loss: "unsupported", source: null }` accepts it.
- With `evaluation: { type: "clips", clips: [{ id: clip, start, end }] }` it holds their motion as morph targets. Seconds count from the earliest start of all surfaces. Set a sampled `position-m` budget on `morph` and grant `{ feature: "morph", loss: "approximated", source: null }` to leave out seconds that the drawn motion passes within that distance. The report gives the greatest distance. Nothing is stated about the time between two recorded seconds.

Budget eight bytes per array entry of every recorded second in `limits.captureBytes`. A surface that tears or is meshed anew becomes one mesh for each span with the same vertices, triangles and coordinates. A scale of zero hides the meshes of the other spans, and the switch lies between the two recorded seconds around the change. Permit an approximated `timing` when the recorded seconds, such as those of a 24 Hz clock, have no exact 32-bit form.

### Snapshot fitted garments

Call `AutoMovieExport.garment(request, layers, t)` with a model request and the layers used for display. Use `evaluation: { type: "rest" }` and a revision identifying the outfit and production second `t`. Choose a second within every layer's accepted interval. Give each layer a distinct subject and match its recorded material ID to its finish. Layers sharing a material ID must share one finish. The alpha of its color becomes the opacity. For an outfit in motion, pass `AutoMovieExport.garmentSurfaces(layers, times)` with the recorded seconds to `AutoMovieExport.surfaces`.

For `automovie export --module`, export the same model request as `exportRequest` and declare `export const exportSource = AutoMovieExport.garmentSource(exportRequest, layers, t)`. Rebind the source when the outfit, time or revision changes. Each acquisition samples the recorded histories independently.

Budget eight bytes per entry in the sampled position, normal, UV, index, color and relief arrays across all layers in `limits.captureBytes`. After admission, prepare and write the model as usual. Each layer becomes a separate part in world metres. The snapshot excludes the wearer.

Allow `{ feature: "animation", loss: "unsupported", source: null }` and `{ feature: "physics", loss: "unsupported", source: null }` to take this snapshot without findings. The CLI rejects garment snapshots with `--strict` because it removes both grants. Keep the original garment records to recover the editable cut, seams, material response and changes in support over time.

For layers with `reliefWeights`, inspect the reported material loss. glTF omits these per-vertex slope multipliers. Grant `{ feature: "material", loss: "unsupported", source: null }` only if all unsupported material losses are acceptable.

### Capture a committed shape edit

While the editor holds one committed revision stable, call `AutoMovieExport.captureShape({ revision, model, frame, parts, weights, captureBytes })`. Pass the immutable template as `model` and the remaining capture allowance in bytes. What the frame cannot supply is taken from the template and named in the `warnings`. A failed result contains located errors and no captured shape.

1. Give `frame` the edited rest positions in metres and matching normals in master vertex order. Include the `rig` of the edited body from the same edit, with all links of the template.
2. List every mesh piece of the master in `parts`. For a single complete mesh in master order, use `[{ id: partId, vertices: null }]`. Otherwise give each part a `Uint32Array` mapping its local vertices to master indices. Repeat indices at seams. All pieces must share the master's coordinate frame.
3. Supply relative `frame.morphDeltas` in the template's target order. Use strictly increasing master indices for sparse support and `null` for dense support. Keep empty regional targets in their original slots. Supply a weight for every slot, including driven targets.
4. On success use `value.model` instead of the template in the acquired generation. Match `value.revision`, charge `value.captureBytes` once, return `value.weights` from `morphWeights` for the edited parts and bind their motion to `value.model.rig`. Keep other models' and parts' own weights.

The editor can reuse its evaluated frame arrays after capture. The captured model still shares unchanged template data. Keep that data and the captured values stable until the generation is released.

## Match the recipient

Supply texture coordinates for every textured surface. A texture reads the set that its `texCoord` names: 0 is `uvs` of the mesh, and 1 to 3 are the entries of `moreUvs`. A part without that set is written without the texture, with a finding. The sets are numbered anew in the file, first those that a texture reads and then the others, and each texture names the new number. Images, samplers and textures have separate identities, so two uses of one image can differ in wrapping or filtering. An image that holds both color and data gets two equal samplers, because some recipients keep one color space for an image with its sampler. Set `target.samplerColorSpaces` to `any` for a recipient that does not. For scaled, turned or offset UVs, declare `KHR_texture_transform` on the recipient. A mapping that the recipient or the extension cannot hold is applied to a coordinate set of its own, which `{ feature: "texture", loss: "baked" }` permits. A normal map under an unequal scale is written with unit axes, and the report gives the angle and the difference in slope against the drawn surface. A mesh whose coordinates have no representable tangent frame is written without one. Both need permission for an approximated `material`.

Declare each material extension supported by the recipient in `target.extensions`. Transmission, index of refraction, clearcoat, specular, sheen, anisotropy and volume use their respective `KHR_materials_*` extensions. Without the extension, the rest of the material is written and each lost member is reported as an unsupported `material` at `[..., "part", id, member]`. The same holds for scattering below the surface, a second normal map, overlays, computed textures, wear and depth offset, which glTF cannot hold. A volume requires positive transmission and thickness and a consistently wound, closed manifold after conversion. A zero attenuation color channel is written as 2^-126 and reported as approximated.

### Cameras and lights

Supply the camera viewport width divided by height as `aspectRatio`. Select the active camera by ID or use the first staged camera. The source camera's vertical `fovY` is in degrees. Exchange converts it to glTF `yfov` in radians. Supply positive near and far distances in metres that remain ordered at float32 precision. The camera and aimed lights look along local −Z. A camera whose `projection` is `orthographic` becomes a glTF orthographic camera with half of the picture's `height` as `ymag`. glTF has no shifted frame and no panorama. A shifted camera is written centred, and a panorama as a perspective camera with its `fovY`, each as an approximated `camera` with a finding.

For a scene or shot, specify `crop` as normalized pixel edges `{ left, top, right, bottom }` measured from the top left of the uncropped projection. A nonempty window must lie inside the full frame, or the full picture is written with a finding. A partial crop goes into the camera's `extras.crop` and, for a production, the shot entry in `timeline.json`. Standard glTF viewers still show the full projection. Allow `unsupported` for `crop` only if the recipient can apply that window separately or the uncropped view is acceptable.

Declare `KHR_lights_punctual` on recipients that support it. Directional light intensity uses lux. Point and spot intensity uses candela. Set a positive range in metres or use zero for an unlimited source, which omits the glTF range. Point and spot lights are approximations because near-field and cutoff behavior varies between recipients. A spot's static `coneAngle` is its outer half-angle in degrees. Set `target.spotPenumbra` in (0, 1] to choose the transition fraction. The inner half-angle equals the outer half-angle times `1 - spotPenumbra`. A light whose cone edges collapse in float32 is left out with a finding. A `distribution` or a `picture` of a light has no glTF form, so the light is written without it, with a finding.

An area light becomes a flat mesh of its width and height that glows towards its local negative Z axis, with `approximated` loss for `area-light`. Declare `KHR_materials_emissive_strength` to give it the luminance of the source in nits. Without it the product of color and intensity is written up to one. Most recipients draw the panel but light nothing with it. Only one that traces emitters does.

Address camera motion with `["scene", sceneId, "camera", cameraId]` and light motion with `["scene", sceneId, "light", lightId]`. Use ordinary node channels for translation and rotation. For the following properties, declare `KHR_animation_pointer` in `target.extensions` when exporting tracks. A snapshot instead bakes the selected values, which `{ feature: "animation", loss: "baked" }` permits. Punctual lights and the emission of a panel require their extension in either case.

| Channel path | Values returned by the clip sampler | Animation error metric |
| --- | --- | --- |
| `yfov` | One vertical field of view in radians for a perspective camera | `angle-rad` |
| `color` | Three linear RGB components from zero to one | `linear-rgb` |
| `intensity` | One nonnegative intensity in the source light's units | `illuminance-lux` for directional, `intensity-cd` for point and spot, `scale` for the panel of an area light |
| `range` | One positive distance in metres for a point or spot with a finite range | `position-m` |
| `coneAngle` | One outer spot half-angle in radians. Exchange derives the inner angle. | `angle-rad` |

Use `STEP`, `LINEAR` or `sampled` for these properties. A nonlinear optical curve needs sampled evaluation. Compare projected landmarks at the centre and corners after import. Check cone edges and illumination separately. Preserving a field value cannot certify a pixel or illuminance budget. Report environment lighting, shadows, exposure and tone mapping separately. Supply outcomes for other unrepresented effects such as focus changes and depth of field.

Check each pointer channel in the recipient itself. The native qualification compares Blender 5.2.6 and Godot 4.8 with each importer's own static conversion at both keys and at interior instants. The channels below do not match it. The Render fixtures reimport the Three.js row with the stock loader and `AnimationMixer`.

| Recipient | Channel path | Imported animation |
| --- | --- | --- |
| Blender 5.2.6 | `coneAngle` | Ignored. The spot keeps its static cone. |
| Blender 5.2.6 | `intensity` of a point or spot light | Converted as directional illuminance, a factor of 4π below the static conversion. |
| Blender 5.2.6 | `range` | Ignored, like the static range. |
| Blender 5.2.6 | `yfov` | Keyed as focal length and interpolated linearly in it. Keys match, but interior angles drift. Denser keys reduce the drift. |
| Godot 4.8 | `coneAngle` | Radians written to the degree property `spot_angle`. The inner angle becomes attenuation relative to the static outer angle. |
| Godot 4.8 | `color` | Applied without the linear to sRGB conversion of the static import. |
| Three.js r187 `GLTFLoader` | All | Skipped with an unknown extension warning unless a KHR_animation_pointer plugin is registered. The static values load. |

For these recipients, deliver the affected properties as a snapshot or correct them after import.

For native shot tracks use `AutoMovieRenderExport.prepareOptics({ id, duration, clock, scene, shot })` from `@automovie/render`. Supply the resolved opening scene and one non-looping occurrence. The adapter reads camera translation and rotation and the shot's punctual light tracks. It converts spot half-angles from degrees to radians. For a changing field of view, supply a separate `yfov` channel directly. Keep unchanged parameters on the staged scene.

## Choose a clock

Select the evaluation on the request and provide a matching generation.

| Subject | Evaluation | Address |
| --- | --- | --- |
| Model | Rest, snapshot or named clips | Model ID |
| Selection | Rest, snapshot or named clips | Scene ID, placement IDs and optional part IDs |
| Scene | Rest, snapshot or named clips | Staged scene ID |
| Production | One frame or a range | Production ID and exact rational output clock |

Snapshots use seconds on a bound evaluation. Clip spans include the terminal sample. Give repeated spans of one clip distinct output names. Production frames count from zero and ranges exclude the end frame. Supply segments that cover the requested output interval, each clipped to it. Give a staged node a pose or a motion. Keep camera, light and placement IDs unique across the same scene, including generated joint addresses.

For timed delivery, supply the bound clip's `channels` and `sample(seconds, side)`. Resolve constraints, attachments and retiming before exposing the final local translations, rotations, scales, morph weights or [optical properties](#cameras-and-lights). Use structured paths from the report to address the selected hierarchy. A joint accepts translation and rotation. A scale on it is left out with a finding, because it would also stretch what hangs from it. A snapshot writes the evaluated pose directly on nodes, which bakes `animation`.

Declare every change of law and mandatory verification time in the channel's `times`. At each such time and at the clipped endpoints, return the actual value for `at` and the corresponding one-sided limits for `before` and `after`. Use the exact supplied second for all three. For a clip with `n` distinct boundaries including both endpoints, reserve `3n - 2` evaluations for these checks. A [posed comparison of changed influences](#deliver-a-model-at-rest) also checks each intervening midpoint, adding `n - 1` evaluations. Adaptive channels can reuse those samples. Cubic derivatives and further refinement also count. One snapshot costs one evaluation. `limits.samples` stops an export that needs more, over all occurrences together. Omit it unless the evaluator is costly.

| Interpolation | Source guarantee |
| --- | --- |
| `LINEAR` | Interpolate vectors linearly and rotations along the shortest spherical arc. Add an intermediate orientation for a half-turn or if float32 rounding changes which arc is shortest. |
| `STEP` | Hold each value up to the next key. The value at a jump owns the right side. A jump whose time float32 cannot hold moves to the nearest instant, with a finding. |
| `CUBICSPLINE` | Supply Hermite translations, rotations, scales or morph weights with incoming and outgoing derivatives per clip second after retiming. A rotation is the polynomial of its four numbers divided by its length. A time, value or rate that float32 rounds is a finding. |
| `sampled` | Give a continuous evaluator and a `surfaceTolerance`, or a sampled animation budget for each local metric, and permit baking. Sampled error cannot certify the whole interval. |

At a half-turn two spherical arcs are equally short. Exchange compares the sign of the unit quaternion dot product before and after rounding the components to float32. Zero and a sign change are findings, and the file holds the arc of the rounded components. The dot product itself uses JavaScript number precision. A reader that rounds each product or accumulates in another order can still choose a different arc near zero. Supply a key on the intended path and inspect intermediate orientations in the recipient.

## Deliver a production

Use `AutoMovieRenderExport.prepareProduction` from `@automovie/render` with a prepared timeline and an evaluator that can advance inherited state from the film opening. Bind each occurrence at its original opening before trimming the requested range. Declare a held stage explicitly. Two shots of a dissolve overlap, and each is written with its full interval. A gap in the segments stays empty and a shot whose topology changes keeps the meshes of its opening, each with a finding. glTF holds no transition. [Write the edit](#hand-the-cut-to-an-editing-application) beside the shots to keep its kind and its length.

Provide the original `surfaceGraphics`, `practicalSurfaces`, `flames` and `adjustments` that the stage cannot carry in `IStage.omitted`. Render reports omitted cues active in the selected range. List other unrepresented tracks in `IStage.outcomes`. Keep the occurrence prefix out of these paths. Render adds it when it binds the stage.

Exchange writes `shot-{origin}/scene.glb` or `shot-{origin}/scene.gltf` and its resources for each occurrence. The origin is the original opening frame, so repeated uses of a shot have distinct paths. Read `timeline.json` for the rational frame rate, half-open frame intervals, selected camera and local sample times. The last pose holds through the final displayed frame. An unchanged STEP channel may omit a redundant terminal key when its time would round. The manifest still determines the duration. A real jump at that instant keeps its key. A clip that ends before its shot holds its last value, with a finding. A standard glTF reader opens one shot at a time. An application must read the timeline to play the cuts.

Set `files: "single"` for one `scene.glb` or `scene.gltf` with all shots. Each shot hangs from a node of its own, which `KHR_node_visibility` shows during the shot. One animation named `film` holds the motion of all shots and these switches, with second zero at the first requested frame. Declare `KHR_node_visibility` and `KHR_animation_pointer` on the recipient, or each shot gets a file of its own with a finding. The file shows one shot at a time. In a dissolve the later shot takes over in the middle, which the report gives as an approximated `visibility` at `["shot", origin, "transition"]`. In a gap nothing is visible. glTF cannot animate which camera is active, so `timeline.json` still names the camera of each shot, with the frames in which it is `shown`.

For a frame `k` within the occurrence, evaluate local time from the exact rational frame rate `numerator / denominator` via `IAutoMovieFilmFrameClock.seconds(k, frameRate, origin, outputStartSeconds)`. The original opening frame has local time zero. At later frames this subtracts `outputStartSeconds` from `k * denominator / numerator` in exact rational arithmetic before rounding once to binary64 when the editor supplied the original opening in seconds, or evaluates `(k - origin) * denominator / numerator` otherwise. For a trimmed shot, subtract its recorded `begin` from local time to seek the exported animation. The bound evaluator has already applied source trimming and speed.

Check the recipient's own frame mapping. The Blender 5.2.6 glTF node importer places keys at `seconds * fps * fps_base`, while Blender playback uses `seconds * fps / fps_base`. For this import path use a scene with `fps_base = 1` or multiply the affected imported key time offsets from zero by `1 / (fps_base * fps_base)`. Recheck key times and poses before relying on synchronization. Verify other importers and animation paths separately.

## Hand the cut to an editing application

`AutoMovieExport.timeline(props)` writes the finished cut as `timeline.otio`, OpenTimelineIO JSON. Pass the delivered cut and frame rate from the render report, the sequence that render drew and its editorial markers. For the command, export the same value as `exportTimeline` from a module of its own.

```powershell
pnpm exec automovie export --module cut.ts --preview
pnpm exec automovie export --module cut.ts --out cut --report audit.json
```

| `media` | Clips | Transitions and retimes |
| --- | --- | --- |
| `delivered` | Each entry's own frames of the one film, on a video and an audio track | Already in the picture, so none are written |
| `shots` | Each entry's range of its shot's take, with handles, on one video track | Written as editable transitions and time warps |

Each layer of the sequence becomes a video track above the entries, named after the layer. OpenTimelineIO states no opacity, window or outline of a clip. Over `shots` a clip that covers a part of the picture is therefore written over all of it and listed in `losses`, with its coverage in the metadata of the clip.

Give media paths relative to the directory that will hold the `.otio` file. A take states the shot second of its first frame, its length and its rate. Set `playbackRate` on a take rendered with the retime already applied.

The file states each schema at its newest version. For an older reader pass `{ schemas: { Clip: 1 } }` as the second argument. A marker keeps the `color` and `comment` that the edit gives it. Pass `marker: (play) => ({ color: "RED", comment: "Too early" })` to state others for this file.

Read `losses` before handing over the file. A fade becomes a custom transition that an application may ignore. A missing take becomes a missing reference. A take too short for its clip and transition, a boundary between two media frames and a marker outside every clip are also listed. A row, rate or path that contradicts the cut is a finding, and the file states what was written in its place. `--strict` refuses a cut with any loss or finding. Grades, dialogue, captions and stems stay outside the file.

## Supply a generation

Acquire an immutable lease or transfer detached data synchronously. The opaque revision must change when geometry, topology, pose, bound evaluation, frame clock, resolved detail or resource identity changes. A model ID alone cannot identify those inputs. Pair edited geometry with its matching rest data and pose. An editor that cannot isolate the generation must return `null`. Pass whatever the provider goes on without to the second argument of `acquire`, and Exchange reports it with its own findings. Implement `generation.release` to free the pinned inputs. Exchange calls it on failure after acquisition, on disposal or after writing.

Supply admitted model and scene records. If a prop is in `generation.props`, its model joins the same ID space as `generation.models`. Declare each model once. Keep placement, camera and light IDs distinct from the playback addresses generated for articulated parts.

For project resources provide the approved media type, positive byte length, redistribution decision and SHA-256 digest. Use PNG or JPEG project textures with straight alpha and UV coordinate `v = 0` at the first file row. Declare the matching media type and set `texture` to `{ row: "first", premultiplied: false }`. Embedded PNGs and project resources must use distinct IDs. Repeated embedded IDs must identify the same data. Nodes, meshes and materials carry the source's identifiers. Everything below one of several placements is named `<placement>/<id>`, a repeated name gets ` #2`, and Three.js removes `/` and `.` from the names it loads. Pass `names: "none"` beside the request to leave the names out. Protect reports as project data because they contain source identifiers.

## Read loss decisions

Check the feature, source components, status and destination of each outcome. A bake can remove editability. An approximation changes a value. An unsupported effect has no destination. Every change without a permission is a finding, so permit each one that the delivery accepts, optionally for one exact source path. A permission cannot waive a numeric limit or remove a required feature.

Sampled evidence gives a maximum and a witness. Continuous coverage also needs a proven bound. An unknown residual explains the missing evidence and misses any required numeric budget. Keep screenplay text, editor history and solver state in the original project.

For clip animation the witness starts with the kind of comparison and the interpolation law.

| Witness | Meaning |
| --- | --- |
| `declared-curve` | The declared playback law was compared with encoded playback. |
| `sampled-curve` | The adaptive evaluator was measured at its own test instants. |
| `observed-curve` | An additional observation gave a larger residual, for example at another joint's key or a skinned surface's midpoint. |

A single sample supplies all channels. Exchange checks additional observations against the encoded curve and reports a contradiction of the declared law even if a large approximation budget would cover the difference. The declared law is written. Numeric limits use the full measured residual. A verification sample cannot establish accuracy throughout the interval. These animation findings have `bound: null`, so a continuous animation budget is missed. If refinement runs out of samples or time precision, the error remains undecided. Contradictory one-sided values identify an invalid playback law independently.

## Compare recipient formats

Choose glTF 2.0 JSON (`gltf`) or its binary container (`glb`) for a scene or model, and OpenTimelineIO (`otio`) for a cut. `AutoMovieExport.writers(module)` lists the writers of a module, and [a format of your own](#write-a-format-of-your-own) joins them. Exchange can read VRM humanoid assignments, including legacy names. That input support gives no VRM or VRMA output capability.

The first table describes the current Node and browser SDK. The CLI runs in Node. “Tested” identifies a conversion checked by an independent reader in a unit fixture. A fixture covers the named behavior only. Full character fidelity and compatibility with any particular editor remain unknown until checked in that editor.

| Subject and recipient | Tested conversion | Limits and loss |
| --- | --- | --- |
| Static architectural prop in glTF Transform | Two nested placements share a mesh. Editing the second moves it from X = 4 to 2 metres while the first stays at −3 metres. | The recipient gets realized triangles. Construction history and parametric variants stay in the project. Check UV seams and each placement's world-space error. |
| Humanoid rig in glTF Transform | A synthetic bend depends on the fifth of eight influences. Reducing to four discards 25% of the total weight, which the request without permission reports as a finding. | Exchange accepts palettes of 1 to 65,536 joints and writes as many sets of four slots as the fullest vertex needs, within `target.influences`. A recipient may accept less. See [skin and corrective losses](#deliver-a-model-at-rest) before relying on morph weights, joints that follow others or linear blending. Humanoid roles and expression rules need a separate mapping. |
| Part-skinned animal in glTF Transform | A mesh bound to a moving part retains the stored bind even when the joint's own surface is excluded. The fixture uses a triangle and a rigid link. | Part skins have four slots per vertex unless `influences` states another number. Test the deformation against the moving link. A whole animal and its procedural gait are outside that fixture. |
| Multi-shot production in a timeline-aware reader | The fixture reconstructs a five-frame cut at 24000/1001 fps with a one-frame opening. It reads shot animations using glTF Transform and checks the manifest separately. | Cameras belong to staged shots. Keep [the manifest](#deliver-a-production) for active camera, timing and repeated occurrences. A single glTF viewer has no cut list and no transition. No reader has opened a [single file](#deliver-a-production) of several shots yet. |

For any row, check [materials, textures and lights](#match-the-recipient) against the recipient's actual extension support. Preserve the report beside the files for source revision, basis, scale, resource identities and feature decisions. A file alone does not establish redistribution rights.

### Candidates for a named recipient

“Native” describes a representation in the cited specification or implementation. “Loss” identifies a feature the proposed route cannot preserve. All conversions in this table are unimplemented and untested in AutoMovie. Treat unmeasured recipient limits as unknown. Never infer a joint limit from a filename or assume that a second weight bank survives import.

| Candidate and reason to reopen | Native fit | Loss or refusal case |
| --- | --- | --- |
| VRM 1.0 when an avatar application requires humanoid roles and usage metadata | One skinned humanoid with [required bone assignments](https://github.com/vrm-c/vrm-specification/blob/94e82dd346fa6cf0337c4421728640e5252dd38e/specification/VRMC_vrm-1.0/humanoid.md), [model terms](https://github.com/vrm-c/vrm-specification/blob/94e82dd346fa6cf0337c4421728640e5252dd38e/specification/VRMC_vrm-1.0/meta.md) and [expressions](https://github.com/vrm-c/vrm-specification/blob/94e82dd346fa6cf0337c4421728640e5252dd38e/specification/VRMC_vrm-1.0/expressions.md). Check morph, material and UV bindings, binary thresholds and blink, gaze and mouth overrides. | Reject a part-skinned animal without the required hierarchy. Test the avatar reader's influence count and material support, including MToon where requested. Omit scene instances, cameras and cuts only with permission. Deliver motion separately. |
| VRMA 1.0 when a second avatar must play a transferable performance | [Humanoid animation](https://github.com/vrm-c/vrm-specification/blob/94e82dd346fa6cf0337c4421728640e5252dd38e/specification/VRMC_vrm_animation-1.0/README.md#L127-L165) over a VRM T-pose, hips translation, bone rotations, expression values and gaze. The destination supplies the avatar, skin and materials. | A clip requiring joint scale or translation of a non-hips humanoid bone cannot transfer directly. Reject a moving animal link or a camera cut as avatar motion. Check custom expression names on both avatars. Keep clip rights and source identity separately. |
| USD and UsdSkel when a scene editor needs [references, instances and variants](https://github.com/PixarAnimationStudios/OpenUSD/blob/ab07024aeea89536be6a150ec7464fa73aaf27a2/pxr/usd/usd/prim.h) or editable rigs | Repeated props can share an asset. Map humanoid or part joints to [ordered skeletons and binds](https://github.com/PixarAnimationStudios/OpenUSD/blob/ab07024aeea89536be6a150ec7464fa73aaf27a2/pxr/usd/usdSkel/skeleton.h), [weight primvars and blend shapes](https://github.com/PixarAnimationStudios/OpenUSD/blob/ab07024aeea89536be6a150ec7464fa73aaf27a2/pxr/usd/usdSkel/bindingAPI.h#L248-L310) and [animation](https://github.com/PixarAnimationStudios/OpenUSD/blob/ab07024aeea89536be6a150ec7464fa73aaf27a2/pxr/usd/usdSkel/animation.h). Joint index and weight arrays need matching interpolation and element size. | A composed stage with animated cameras alone cannot reconstruct the film's shot choices or procedural corrective laws. Require an explicit edit mapping. Check material translation, independent overrides, joint limits, layer dependencies and source revision after composition. |
| FBX only for a named editor and version that require it | An external Blender conversion can target a skinned character with [shape channels and sampled animation](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/scripts/addons_core/io_scene_fbx/export_fbx_bin.py). The inspected writer sets [binary version 7400](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/scripts/addons_core/io_scene_fbx/fbx_utils.py#L23). | Reject a request to retain live procedural drivers or the complete cut list through a baked take. Measure instance sharing, bone axes, bind matrices, weight counts, shape ranges, cameras, materials and key timing in the requested editor. Record the source report and converter options. |
| OBJ and MTL when a surface tool accepts only static meshes | A [static prop](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/source/blender/io/wavefront_obj/exporter/obj_export_mesh.cc) with positions, faces, normals, UVs and material assignments. Agree on units, axes and texture paths separately. | Expand instances for this route. Reject an editable skinned animal, corrective controls, cameras or animation. A frozen pose needs explicit baking permission. Check each material translation and keep unit, revision and texture provenance outside OBJ. |

### Reproduce the comparisons

From the repository root with the locked dependencies installed, run these focused fixtures. They operate in memory. The VRM suite checks input mapping only.

```powershell
pnpm automovie export --help
pnpm --filter @automovie/exchange test garmentExport.test.ts exportGeometry.test.ts exportSkin.test.ts exportAnimation.test.ts exportOptics.test.ts exportStagedScene.test.ts exportProduction.test.ts vrmHumanoidBones.test.ts
pnpm --filter @automovie/render test src/internal/export-gltf/exportNormals.test.ts src/internal/export-gltf/exportCameraLight.test.ts src/internal/export-gltf/exportOpticsPointer.test.ts src/internal/export-production/exportProduction.test.ts
```

The Exchange fixtures use glTF Transform 4.5.0 for reimport and Khronos glTF Validator 2.0.0-dev.3.10 for structural checks. The Render fixtures reimport with the Three.js r187 `GLTFLoader`. To inspect files manually, run the [box example](#run-the-production-command) in a production. Import `figure/scene.glb` and `parts/scene.gltf` separately with their adjacent resources. Compare the local extents of 0.5, 0.25 and 1 metre in X, Y and Z and verify that the second import resolves its buffer without the first folder.

For a future candidate, repeat its positive and refusal cases above. Require the consumer to name the reader version and host before conversion. Pin the converter build, source revision, executable digest, options and reader revision for each run. Recheck after any change. The following are source pins and proposed import procedures. They do not certify a binary release.

| Recipient and proposed host | Independent import and redistribution checks |
| --- | --- |
| VRM and VRMA in a browser | Register [VRMLoaderPlugin](https://github.com/pixiv/three-vrm/blob/52e006029a3180f004a3fcbcdbfe2cb8ee193d89/packages/three-vrm/src/VRMLoaderPlugin.ts) and [VRMAnimationLoaderPlugin](https://github.com/pixiv/three-vrm/blob/52e006029a3180f004a3fcbcdbfe2cb8ee193d89/packages/three-vrm-animation/src/VRMAnimationLoaderPlugin.ts) with Three.js GLTFLoader. Open each avatar, inspect roles and metadata, then play the same clip on both and compare hips, gaze and simultaneous blink and speech. Retain [MIT notices](https://github.com/pixiv/three-vrm/blob/52e006029a3180f004a3fcbcdbfe2cb8ee193d89/LICENSE) when redistributing the reader. Verify avatar and motion permissions independently. |
| USD on a desktop workstation | Open the stage in OpenUSD, switch variants and resolve all layers. Import the selected composition into [Blender's USD skeleton reader](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/source/blender/io/usd/intern/usd_reader_skeleton.cc) and compare rest, bent joints and an active blend shape. The pinned OpenUSD source uses the [Tomorrow Open Source Technology License 1.0](https://github.com/PixarAnimationStudios/OpenUSD/blob/ab07024aeea89536be6a150ec7464fa73aaf27a2/LICENSE.txt). Check its license, modification, attribution and NOTICE requirements before distributing binaries or source. |
| FBX through a separately installed desktop converter | Import the GLB in the pinned Blender build. Set units, axes, bake step and key simplification explicitly. Export FBX, evaluate the take with [ufbx](https://github.com/bqqbarbhg/ufbx/blob/29903ab594e6c569e41ec1bf683aff23a5356116/ufbx.h) and reopen it in the named editor. Compare joint and surface positions between keys as well as at keys. Retain the [ufbx MIT notice](https://github.com/bqqbarbhg/ufbx/blob/29903ab594e6c569e41ec1bf683aff23a5356116/LICENSE) when using that license option. |
| OBJ through a desktop converter, read in a browser | Export the static selection and MTL together. Load the MTL and its images first, then supply those materials to [OBJLoader](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/loaders/OBJLoader.js). Compare winding, seams, extents and material boundaries. Retain the [Three.js MIT notice](https://github.com/mrdoob/three.js/blob/r187/LICENSE) if distributing the reader. |

Keep native converters outside the AutoMovie packages. The cited Blender exporters carry GPL-2.0-or-later notices. Keep Blender separately installed and review license and source obligations before redistributing it or its components. Clear third-party models, textures and motion rights separately. Require explicit conversion through the same admission, permissions, budgets and [loss report](#read-loss-decisions) as the original delivery. Preserve source-to-recipient identifiers and report losses from each stage. Report a required feature or bound that the recipient cannot verify.
