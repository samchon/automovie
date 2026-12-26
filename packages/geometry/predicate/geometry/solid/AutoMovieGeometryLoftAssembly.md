# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.mesh

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`mesh`, `prepareLoftSolid`, `meshLoftGrid`, `shareLoftSkin`, `contourLoftComposition`, `faceLoftPlane`, `relateLoftFrame`, `leaveLoftFrame`, `turnLoftFrame`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`mesh`, `prepareLoftSolid`, `meshLoftGrid`, `shareLoftSkin`, `contourLoftComposition`) was read in full. Method: prepares periodic/open C2 cubic loft solids (`4`/`5`/`6` knot/ring layout), meshes a single part that neither folds nor crosses itself from its own samples along and round it (`meshLoftGrid`), and for every other tree evaluates CSG union/difference smooth-blended signed distances (`shareLoftSkin`), and extracts a closed manifold mesh via dual contouring (`contourLoftComposition`, `16`-grid octree subdivision) with optional exact plane reflection (`faceLoftPlane`, `leaveLoftFrame`, `turnLoftFrame`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts across unrelated shapes, unions, differences, mirrors, and scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.prepareDistance

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareDistance`, `prepareLoftSolid`, `readLoftSolid`, `listOppositeLoftPoints`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareDistance`, `prepareLoftSolid`, `readLoftSolid`) was read in full. Method: prepares a loft solid's C2 cubic skin (`prepareLoftSolid`) and evaluates signed nearest-triangle distance with exact ray-winding sign (`readLoftSolid`), returning negative values inside and positive values outside.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.reduce

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`reduce`, `reduceLoftSketch`, `findLoftLandmarks`, `listOppositeLoftPoints`, `measureLoftFacing`, `reduceCubicKnots`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`reduce`, `reduceLoftSketch`, `reduceCubicKnots`, `measureLoftFacing`) was read in full. Method: greedily drops sketches (`minimum = 6` tipped / `4` untipped) and ring points (`minimum = 4`) whose refit C2 cubic splines stay within `tolerance + slack` along `measureLoftFacing` normals (`1e-9` zero-length guard) while retaining corners, pinned indices, symmetry groups, and prominent landmarks.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.reflection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`reflection`, `reflectAcrossPlane`, `AutoMovieGeometrySolidVector.{unit,dot}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`reflection`, `reflectAcrossPlane`) was read in full. Method: Householder plane reflection `p - 2 n (n . (p - o))` using unit plane normal `n`; throws `RangeError` when the plane normal has zero length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts across scales `0.1`, `1`, `10` plus zero-normal `RangeError` refusal.

- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.turns

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`turns`, `turnAboutAxis`, `AutoMovieGeometrySolidVector.{unit,rotate,sub}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`turns`, `turnAboutAxis`) was read in full. Method: generates `count` evenly spaced right-handed Rodrigues rotations `2*pi*k/count` about `axis`; throws `RangeError` for non-integer, `NaN`, nonpositive `count`, or zero-length axis direction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts across scales `0.1`, `1`, `10` plus zero-direction, `0`, and `NaN` count `RangeError` refusals.

- satisfied: true
