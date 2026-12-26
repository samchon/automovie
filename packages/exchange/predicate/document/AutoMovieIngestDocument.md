# src/document/AutoMovieIngestDocument.ts#AutoMovieIngestDocument.ingestDocument

## @evidence .agents/skills/contracts/clauses.md#format-decides

The glTF structure and the caller's stated assumptions decide the result. Node names are carried, not interpreted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

`src/internal/gltf-document/toTrack.ts` checks every animation output value for finiteness and rejects damaged channels with a finding; `src/internal/gltf-document/readGltfNodeTransform.ts` checks node translation, rotation and scale for finiteness, substituting identity components and naming `nodes[i].{translation,rotation,scale}` in `findings`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

glTF 2.0 is the format read; the call path holds no chosen tolerance beyond those the specification states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/gltf-document/ingestGltfDocument.test.ts` calls `AutoMovieIngestDocument.ingestDocument` on unrelated scene graphs, animation interpolations and targets, normalized integer rotations, cyclic hierarchies, malformed channels, and non-finite node transforms and outputs.

- satisfied: true

# src/document/AutoMovieIngestDocument.ts#AutoMovieIngestDocument.skeletons

## @evidence .agents/skills/contracts/clauses.md#format-decides

The skins, joint hierarchy and matrices of the file decide the result. Joint names are returned as written.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

`src/internal/gltf-document/readGltfSkeletons.ts` checks every inverse bind matrix and composed rest matrix for finiteness, substituting identity and naming `skins[s].inverseBindMatrices[j]` or `nodes[n].{translation,rotation,scale}` in `findings`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

glTF 2.0 skins; a missing inverse bind matrix is the identity, as the specification states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/gltf-document/readGltfSkeletons.test.ts` calls `AutoMovieIngestDocument.skeletons` on a 60-joint horse, a multi-root wagon/door/trailer, a sheared rig, a crane with non-finite bind and rest data, and cyclic hierarchies.

- satisfied: true
