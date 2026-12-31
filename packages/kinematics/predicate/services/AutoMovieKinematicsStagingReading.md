# src/services/AutoMovieKinematicsStagingReading.ts#AutoMovieKinematicsStagingReading.defaultRank

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Returns the default `AutoMovieStagingRank` for a wish kind (`"relation"`, `"clearance"`, `"balance"`, or `"other"`) from `DEFAULT_RANKS` (`src/internal/staging-reading/DEFAULT_RANKS.ts`). Contains no motion-, action-, character-, or rig-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Direct O(1) property lookup.
- Direct calculation: reviewed and applied. Static table lookup (`DEFAULT_RANKS[of]`) with zero computation, solving, or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Centralizes default rank values in one shared constant table.
- Bounds: reviewed and not applicable. Exact constant lookup.
- Simplification: reviewed and applied. Single table lookup with zero allocations.
- Approximation: reviewed and not applicable. Exact lookup.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads immutable `DEFAULT_RANKS` constant directly with no global caches or `WeakMap`, requiring zero preparation and zero playback solves.
- satisfied: true

# src/services/AutoMovieKinematicsStagingReading.ts#AutoMovieKinematicsStagingReading.locate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Maps a finding path (`segments`) in a mended resolved staging back to its original indices in the authored declaration by accounting for omitted entries in `staging.leftOut` (`src/internal/staging-reading/locateDeclared.ts`). Contains no motion-, action-, character-, or rig-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `segments` directly by reference when `leftOut.length === 0`, doing zero work on clean stagings.
- Direct calculation: reviewed and applied. Shifts numeric list indices directly using sorted per-parent omission lists with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Separates `locateDeclared.prepare(leftOut)` indexing from O(depth) path remapping.
- Bounds: reviewed and not applicable. Exact index offset adjustment.
- Simplification: reviewed and applied. A single question sorts the omissions of its own staging once and returns `segments` by identity on a clean one.
- Approximation: reviewed and not applicable. Exact path index mapping.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Returns `segments` by identity when `leftOut` is empty, internal batch callers (`reportPlayed.ts`) reuse `locateDeclared.prepare` directly, and uses no global caches or `WeakMap`, requiring zero playback solves.

- satisfied: true

# src/services/AutoMovieKinematicsStagingReading.ts#AutoMovieKinematicsStagingReading.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[coordinateTracks](../../src/internal/staging-reading/coordinateTracks.ts) expands a declared oscillation in its own group, member or choice. [expandOscillation](../../src/internal/staging-reading/expandOscillation.ts) requires one initial key with literal excursions, an eased pace and an instant or edge with a literal offset. For n complete cycles and k values the expanded declaration contains 2n + 1 keys and k values per key. The clock uses the initial offset plus an integer multiple of the half period. Values follow the previous excursion times the negative square root of retention, with an optional zero at the final stop. All rates are zero at the extrema. There is no integration of physical forces in this expansion.

Turns a declared staging and its admitted rigs into one in which every occurrence, moment and name has a number, by [readStaging](../../src/internal/staging-reading/readStaging.ts). It opens groups, cycles and choices, reads numbers and names, bounds the moments and leaves out what cannot be read. Statement kinds are all it tells apart.

[compileStagingMotion](../../src/internal/staging-playing/compileStagingMotion.ts) reads a staging again with each decision through the injected `passes.readStaging`, and [AutoMovieKinematicsStagingOpening](../../src/services/AutoMovieKinematicsStagingOpening.ts) reads it first. Checks of numbers and reports belong to Geometry.

A relation's exclusion can state `every` pass of a cycle. [listStatements](../../src/internal/staging-reading/listStatements.ts) writes such exclusions out once all statements of its call are listed, so a cycle behind the relation counts. [unrollExclusions](../../src/internal/staging-reading/unrollExclusions.ts) lets adjacent exclusions of one cycle take turns, pass by pass. A moment that names a statement of the cycle without `pass` means the present pass, `later` counts from it, and beyond the first or last pass it is the begin or end of the cycle. A name found outside the cycle and a numbered pass stay the same in every pass. Each written exclusion keeps its declared index, so parts are cut and bounded as if listed one by one while findings and remedies name declared places. A name that leads to no cycle is a finding on that exclusion. [readWhole](../../src/internal/staging-reading/readWhole.ts) reads the declared values once, through the first pass, and writes out the read values for the parts.

[readBody](../../src/internal/staging-reading/readBody.ts) resolves a fitted sheet, its carrier and both moments in the staging scope. [boundMoments](../../src/internal/staging-reading/boundMoments.ts) relates the fit to both lifetimes and its closing duration. A missing carrier names the offending entry and [listRemedies](../../src/internal/staging-reading/listRemedies.ts) can omit that entry independently.

A goal can state two unwrapped headings instead of a count of whole turns. Each heading is any number of a staging: a draw, a table over a manner, a length or a shared name. [settleWindings](../../src/internal/staging-reading/settleWindings.ts) reads both in the scope of the goal once all statements are listed, so a manner or a name behind the goal counts too. The goal is left out only then, where the short arc alone reaches the heading. Before, the headings took plain numbers and their sums alone, because they were counted while the statements were still being listed.

Compiler supplies `placementStarts` only for defaults inferred from the named ground. [Body reading](../../src/internal/staging-reading/readBody.ts) lets a compatible earlier state supply a start at the opening and lets a selected change begin the body. A skipped change cannot make an otherwise absent body appear.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. A cycle until a moment is opened for the passes that its bounds can need, and never for more. That count asks for one distance, from the stop back to the begin, so [prepareBounds](../../src/internal/staging-reading/prepareBounds.ts) asks [leastDistances](../../src/internal/staging-reading/leastDistances.ts) for the way to that begin alone. Of the components of the bounds only those are visited that lead there and that the stop reaches. The other two uses, [orderDistance](../../src/internal/staging-reading/orderDistance.ts) and `refuseRings`, read a row of all moments and keep it. Tolerances, clearances and materials are checked in the first round alone. Headings are read for goals that state them. A staging without one only walks its list, and one without a manner keeps no open admissions.
- Direct calculation: reviewed and applied. Names, numbers, symmetries and bounds follow from the text. The whole turns between two headings are `ceil((|to - from| - 180) / 360)` with the sign of the turn.
- Solving: reviewed and applied. The one unknown that needs rounds is how often a cycle until a moment runs, because the bounds that count it exist only once it was opened. Each round counts at least one cycle more, and a cycle that was counted is not counted again, so they end. Leaving out what cannot be read takes something away in each round and ends as well. A staging without a fault is read once for that.
- Decomposition: reviewed and applied. Listing, counting headings, cutting relations, reading statements and bounding moments follow each other. Headings come behind the listing, because they can read what is declared later, and before the cutting, because a goal that is left out bounds no moment.
- Bounds: reviewed and applied. Passes are limited to `MAX_CYCLE_PASSES` for one cycle and for a whole staging, before their moments are made. Each number is checked against its domain, in which infinity is a legal limit. [countPasses](../../src/internal/staging-reading/countPasses.ts) refuses a length of 0 or less, and [leastDistances](../../src/internal/staging-reading/leastDistances.ts) raises a distance only where the new one is greater. The way to one moment settles each component in the order and with the limit of rounds of the whole row, and it hands on the same bounds inside of the slice, so its answer has the same bits, also where bounds contradict each other.
- Simplification: reviewed and applied. A count of turns is written into its occurrence, so its headings are not read again. A shared heading is read once and kept for all that name it. Goals that are left out leave the list together, in one walk.
- Approximation: reviewed and not applicable. Nothing is fitted or sampled.

[readStaging](../../src/internal/staging-reading/readStaging.ts) keeps the optional occurrence observer on the private reading. [readChoices](../../src/internal/staging-reading/readChoices.ts) charges each candidate before copying the reading. Nested trials inherit the observer even for a group checked only for faults. [listStatements](../../src/internal/staging-reading/listStatements.ts) counts a statement before assigning its address, including nested passes and phase outlines. A conditional cycle also spends its pass count before allocating moments. A refused product charges the preflight visits alone for its unopened children. A later pass needs a newly determined cycle count. The list of static declarations serves both replacement and placement checks for all passes on the same text.

Writing out recurring exclusions costs work and memory in proportion to the passes times the exclusions that recur, which `MAX_CYCLE_PASSES` bounds in its first factor and the declaration in its second. It is done twice for a relation, over the stated values to cut its parts and over the read values to fill them. Which declared names belong to the cycle is looked up once for each moment reference of one expansion, not once for each pass.

The initial instant and outer cycle account for two, and each outer pass adds an inner cycle and three instants. At `MAX_CYCLE_PASSES` the product was refused after the first two calls. With an end at three seconds and one second per pass, the provisional and final readings charged one and three passes and one renewal. Repeating the request added no opening or trial.

The opening uses the same resolved moment number zero as [continueStaging](../../src/internal/staging-playing/continueStaging.ts). A later start keeps the placement unless a change gives a frame.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One reading keeps its state in the `IReading` that `createReading` makes for it, and nothing outside of it. There is no global cache and no `WeakMap`. The rigs come admitted from the caller and are not admitted again.

[registerPasses](../../../compiler/src/internal/staging-compilation/registerPasses.ts) supplies the observer inside the computation of `stagingCompilation.reading` when a trial is active. The record key contains the unit and reading inputs. Reusing the answer opens no statements and adds no occurrence charge.

Headings go through `readNumber`, `readShared` and `admitManner` like every other number of a statement, so the reader has no evaluation of its own beside theirs. A manner whose time stays open for a goal is confirmed with the bounds when the goal is kept. For a goal that is left out it is told as open, because no bounds will come.

The reading is written before playback, which reads the motion alone. An edited staging is read anew, and an undone edit gives the same text and so the same answer: [drawNumber](../../src/internal/staging-reading/drawNumber.ts) derives each draw from the seed, the key and what `per` names, and never from other statements. `occurrence` names the statement's path with its passes, so each occurrence draws anew. `body` names the one body of the statement or of the seeding manner, and a shared input of a group adds its name. `pass` names the innermost cycle around the occurrence by its path, its own passes and the current pass, so two statements of one pass with one key draw the same, another pass or another cycle draws anew, and a staging outside every cycle is one pass. Which played spans survive an edit is decided by `AutoMovieKinematicsStagingPlaying.play`.

All open cycles of one reading share the graph of their bounds and what leads to the last two begins.

[readStaging](../../src/internal/staging-reading/readStaging.ts) forms one set of placement defaults per read outside the repair and cycle loops. [compileStagingMotion](../../src/internal/staging-playing/compileStagingMotion.ts) supplies the same ids to opening and decision reads through one bound `readStaging`, which the opening had not been given before. The ids are part of the input of the reading, so an answer without them is never taken for one with them.

- satisfied: true
