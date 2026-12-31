# Generation lifetime

Transfer ownership of the acquired generation from admission to the prepared export. Release it exactly once on disposal or before returning a failure or completed delivery.

Acquire an immutable lease or transfer detached data synchronously. Change the opaque revision when geometry, topology, pose, bound evaluation, frame clock, resolved detail or resource identity changes. Pair edited geometry with its matching rest data and pose. Return `null` when the editor cannot isolate the generation. Pass provider state to the second argument of `acquire` and report it with Exchange findings. Implement `generation.release` to free pinned inputs. Exchange calls it on failure after acquisition, on disposal or after writing.

Supply admitted model and scene records. A prop in `generation.props` joins the same ID space as `generation.models`. Declare each model once. Keep placement, camera and light IDs distinct from playback addresses of articulated parts.

For project resources, provide the approved media type, positive byte length, redistribution decision and SHA-256 digest. Use straight-alpha PNG or JPEG with UV `v = 0` at the first file row, declare the matching media type and set `texture` to `{ row: "first", premultiplied: false }`. Keep embedded PNGs and project resources under distinct IDs. Repeated embedded IDs must identify the same data. Nodes, meshes and materials carry the source's identifiers. Names below several placements use `<placement>/<id>`, a repeated name gets ` #2`, and Three.js removes `/` and `.`. Pass `names: "none"` to leave names out. Protect reports as project data because they contain source identifiers.

See the [generation guide](../../../docs/export.md#supply-a-generation) for examples.

Consume each borrowed sample before the next read. Copy only values that must survive that read.
