# src/document/AutoMovieIngestDocument.ts#AutoMovieIngestDocument.ingestDocument

## @evidence .agents/skills/contracts/clauses.md#format-decides

The glTF structure and the caller's stated assumptions decide the result. Node names are carried, not interpreted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Animation output values are read with only a length check (`src/internal/gltf-document/toTrack.ts:59-64`), and node translation, rotation and scale are copied unchecked (`src/internal/gltf-document/readGltfNodeTransform.ts:8-10`), so a non-finite value enters the document with no finding. Repair: check finiteness, leave out the track or use the identity, and name the path.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

glTF 2.0 is the format read; the call path holds no chosen tolerance beyond those the specification states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls the public function; the tests call `src/internal/gltf-document/ingestGltfDocument.ts`. Repair: call `AutoMovieIngestDocument.ingestDocument` on unrelated documents.

- satisfied: false

# src/document/AutoMovieIngestDocument.ts#AutoMovieIngestDocument.skeletons

## @evidence .agents/skills/contracts/clauses.md#format-decides

The skins, joint hierarchy and matrices of the file decide the result. Joint names are returned as written.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Inverse bind matrices are copied with no finiteness check (`src/internal/gltf-document/readGltfSkeletons.ts:74-77`), and rest transforms come unchecked from the node (`src/internal/gltf-document/readGltfSkeletons.ts:103`), so non-finite bind data is returned with no finding. Repair: check each matrix and transform, use the identity and name the skin and slot.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

glTF 2.0 skins; a missing inverse bind matrix is the identity, as the specification states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls the public function; `src/internal/gltf-document/readGltfSkeletons.test.ts` calls the internal one. Repair: call `AutoMovieIngestDocument.skeletons` on unrelated skinned files.

- satisfied: false
