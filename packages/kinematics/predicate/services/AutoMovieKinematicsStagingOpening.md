# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`staging-opening/readDeclaration.ts` takes inline rigs or resolves their references through the caller. The staging names the links to retain. Earlier samples and admitted rig digests decide which bodies may continue without a declared start.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The reader admits rigs in declaration order, resolves the staging with continuation ids, then requests dependencies if a staging exists. [Rig admission](AutoMovieKinematicsRigAdmission.md) gives the methods for link ordering, inertia and joint limits. When a derived-unit tolerance is missing, `StagingReading.read` reports a warning and `assumeError` uses 1% of the largest supplied magnitude or the staging distance tolerance when every magnitude is zero.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

A missing rig leaves a null entry while the reader continues with the other bodies. It prefixes inline findings with the body's rig path and attaches reference findings as causes. It omits duplicate admission errors owned by a referenced declaration. The result retains warnings and any usable staging with its reads. The standard staging reader returns null when no body survives. A null dependency result also leaves no complete reading.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [opening test](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsStagingOpening.test.ts#L32-L41) requires successful readings of the person, horse and excavator declarations. It compares body counts and the number of dependency rows with the number of resolved statements. The [continuation case](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsStagingOpening.test.ts#L67-L192) supplies a rotated earlier sample at scales 0.1 and 10 and checks that the resolved body can omit its start. Neither assertion inspects the dependency contents. Check the actual resolved references and the surviving bodies and findings when one rig fails.

- satisfied: false

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.adopt

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`adoptState` looks up each earlier body by its declared id and compares the digests of its current and whole rigs. Only a present sample with different numbering of the same whole rig needs conversion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`prepareWholeRig` expands the earlier sample before `matchRigs` and `pickRows` select coordinates, frames and speeds for the next rig. Link rows hold seven frame components and six velocity components. The conversion matches opened couplings by id and leaves held links and relations in the earlier numbering.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

A null input has no earlier state to renumber. The function returns the original state when no body changes. It rebuilds link velocities through `TreeSweep.sweep` only when velocities are present and the whole rig needs more rows. Rebuilt arrays belong to this conversion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [adoption checks](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsStagingOpening.test.ts#L67-L160) cover a null prior state and one pruned hinge chain at two scales with the same root rotation. They check the new digest and coordinate values 20 and 10. Exercise the public conversion on a different hierarchy and compare frames and rates as links are restored and removed.

- satisfied: false

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.goOn

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The input consists of the new rig map and the earlier state's body ids, sample presence and rig digests. A body's geometry has no role in the comparison.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`goingOn` visits the earlier bodies in order. A present sample contributes its id when the new rig under that id has the same digest. An empty match list yields an object without `goesOn`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

The single pass builds a local list. A missing earlier state yields no candidates. Excluding absent samples or changed rigs is the selection rule and changes neither input.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [continuation assertions](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsStagingOpening.test.ts#L162-L164) expect one matching id for the adopted chain and an empty object for a null state. Both scale variants use that chain. Check a mixed list of unrelated rigs, including a matching id with a changed digest and an absent sample with a matching digest.

- satisfied: false

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.start

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The earlier sample supplies the root frame in world coordinates, link velocities and joint values and rates. The rig determines the size of a missing rate vector.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`startFromState` reads link zero in world coordinates, passes through coordinate values and fills missing rates or root velocities with zeros. The root velocity has three linear and three angular components.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

A body absent at the requested instant has no world start, so the answer is null. For a present sample the function reads the root rows directly and allocates zero vectors only for omitted data. It keeps no prior sample.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [start checks](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsStagingOpening.test.ts#L166-L170) compare only the present chain's X position with twice its scale and require null for an absent body. Compare the full transform, coordinate values and velocities on unrelated rigs with different orientations, including a sample without rates.

- satisfied: false

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.declareRigs

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The resolved staging supplies the body order. The optional array of original rigs follows that same order independently of the current leg's tie states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

When the array exists, `declareRigs` replaces each body's rig with the element at its body index and preserves all other fields. Without the array it returns the staging unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

Only the replacement branch copies the staging and bodies. The original records and supplied rigs remain untouched. The operation performs no admission or pose calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [rig substitution test](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsStagingOpening.test.ts#L59-L63) checks staging identity without replacements. It then supplies the same rigs already present and checks body count. Give several bodies distinct replacement rigs and compare each resulting rig with its declared counterpart.

- satisfied: false

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.silence

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The caller selects statement indices in a resolved staging. The dependency pass reads the remaining frame, body, coordinate and statement references.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`silenceStatements` replaces each selected statement with an inert instant at the same index. `muteStatement` preserves its address and moment indices while clearing its reads and rank. `silenceReading` requests dependencies for the revised staging.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

An empty selection reuses both the staging and its dependency rows. A nonempty selection requests one new reading. On failure, `valueOrBefore` reports the errors through the supplied pass and returns the earlier rows. The standard `StatementReads.find` returns a successful reading.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [silencing test](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsStagingOpening.test.ts#L43-L57) checks staging identity for an empty set. After selecting the last statement it checks only the list length, which would also pass if nothing changed. Compare the muted entry, preserved moments and recomputed dependencies on unrelated declarations.

- satisfied: false
