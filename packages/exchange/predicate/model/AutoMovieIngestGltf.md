# src/model/AutoMovieIngestGltf.ts#AutoMovieIngestGltf.inspect

## @evidence .agents/skills/contracts/clauses.md#format-decides

The glTF or GLB structure decides the report; names are reported, mappings are those the file declares.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Non-finite values, bad accessors and sparse data are refused or named, and sizes are checked before allocation (`src/internal/gltf/`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

glTF 2.0 and VRM; the quaternion length tolerance and weight steps cite glTF-Validator.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Public calls only re-read the package's own exports; `src/internal/gltf/inspectGltfBytes.test.ts` calls the internal function. Repair: call the public function on unrelated third-party-shaped files.

- satisfied: false
