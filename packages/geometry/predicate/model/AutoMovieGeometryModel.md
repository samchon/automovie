# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.install

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `install` holds 2569 declarations (97613 lines) and was not read in full. The call path reaches `GARMENT_PROVIDER` (src/internal/model-runtime/GARMENT_PROVIDER.ts:11), which names garments as a kind of model. 162 more declarations on the path carry such knowledge, among them `ENVIRONMENT_MODEL`, `installCut`, `bladeForm`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `install` holds 2569 declarations (97613 lines) and was not read in full. 223 of 2569 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0x100_0000` (src/internal/model-tangents/modelTangents.ts:51), `4` (src/internal/model-tangents/modelTangents.ts:113), `1e-12` (src/internal/model-runtime/modelState.ts:133), `1e-6` (src/internal/rig-reading/UNIT_TOLERANCE.ts:7) (500 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `install` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/model-runtime/installModel.test.ts). Repair: add a test of src/model/AutoMovieGeometryModel.ts:20 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
