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

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.prepareNet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareNet`, `composeLoftNodes`, `shareLoftSkin`, `contourLoftComposition`, `prepareLoftSkinNet`, `measureLoftJoins`, `prepareStandSearch`, `meetLoftStands`, `walkOnStand`, `rescaleLoftStation`) carries no action, body, body part or kind of scene object. A crossing is any edge or face of the mesh between vertices of different owners. The tree and its sketches decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Method: the mesh of `mesh`, with each vertex written as station, turn and height on the part that shapes it, and as station and turn on every other part within three join widths and four cells. The limit is an estimate and grows with both. A crossing is refined by Newton's method on the tangent planes of its two or three skins, at most 16 steps to a hundredth of the finest cell. Where that ends without a meeting, the smaller part counts as lying on the others.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts on two joined balls, with a mirror plane away from the origin and without one. src/internal/loft-net/carryLoftSkinNet.test.ts varies a ball on a tube, three balls that meet in points, a hollow and a symmetric body.

- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.carry

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`carry`, `composeLoftNodes`, `carryLoftSkinNet`, `spreadLoftShifts`, `walkLoftComposition`, `cutLoftReading`, `blendLoftReadings`, `openLoftFaces`, `meetLoftStands`, `walkOnStand`) carries no action, body, body part or kind of scene object. The net and the sketches decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Method: crossings are met again by Newton's method. Their shifts spread by a screened Poisson equation on the net, solved by conjugate gradients with a Jacobi preconditioner to a ten-thousandth in at most 400 steps, and die away over twice the greatest shift of the part. Each vertex then lands on the blended skin in at most four Newton steps, to a hundredth of the finest cell. Faces under a mean ratio of 0.2 are opened by smart Laplacian smoothing in at most eight rounds. The limits are estimates and scale with the cells. A crossing whose skins no longer meet is named in `lost`, and its vertices then stand on the skin nearest to them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts with other radii, distances and numbers of sketches, and with balls that no longer meet, whose names are given. src/internal/loft-net/carryLoftSkinNet.test.ts varies the shapes as for `prepareNet` and compares turned faces, angles and the distance to the skin with a contoured mesh.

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
