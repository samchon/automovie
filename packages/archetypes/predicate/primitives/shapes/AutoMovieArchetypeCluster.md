# src/primitives/shapes/AutoMovieArchetypeCluster.ts#AutoMovieArchetypeCluster.branching

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`branching` delegates once to `src/internal/primitives/cluster/declareClusterBranching.ts#declareClusterBranching`. The helper imports only the interface and the public Cluster type. It wraps the authored element and bound growth rule in one Interface `pattern` shape (adding only the `type: "growth"` discriminant), emits one leaf of the authored matter/drawing and a static `base` port, and performs no branch generation, seeded draw, scaling or geometry. The compiler binds the rule expressions; Geometry's pattern/vegetation form builder evaluates growth, copies and mass.

`src/primitives/shapes/cluster.test.ts#cluster branching and loose compile symbolic elements` is the written symbolic branching and loose staged compilation case; it has not been run here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeCluster.ts#AutoMovieArchetypeCluster.grid

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`grid` calls only `src/internal/primitives/cluster/declareClusterGrid.ts#declareClusterGrid`, wrapping the bound element and lattice rule in a `pattern` leaf with the `lattice` discriminant unchanged in meaning. No lattice place counting, outline clipping, rotation or cut is computed locally; authored values, shifts, turns and fill outlines pass unchanged to the compiler and Geometry pattern form construction.

`src/primitives/shapes/cluster.test.ts#cluster grid binds symbolic cell and pitch inputs`, `#cluster grid compiles in mirrored and rotated occurrences`, and `#cluster faulty element passes unchanged for ordered findings` are written valid, symbolic, mirrored/rotated and faulty cases; execution is left to CI.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeCluster.ts#AutoMovieArchetypeCluster.loose

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`loose` calls only `src/internal/primitives/cluster/declareClusterLoose.ts#declareClusterLoose`. It wraps the authored element and bound scatter rule in a `pattern` leaf with the `scatter` discriminant and passes seed, place, variation, shade and stem fields unchanged. The primitive does not draw random values, place copies, sort or repair any field; Geometry's scatter form builder owns seeded placement, clipping and generated geometry, and the compiler reports findings at authored rule paths.

`src/primitives/shapes/cluster.test.ts#cluster branching and loose compile symbolic elements` is the written symbolic scatter case through the public staged part assembly path. It checks the authored pattern declaration, then compiles a drawing-weight loose leaf whose local rosette axis places two copies with draw-bound cell and reach; it asserts the drawn extents, null mass and no solids or mass rows. Geometry's `scatterLeaf` owns the local axis and `scatteredForm` placement, and the primitive adds no calculation or repair. This case has not been run here.

- satisfied: true
