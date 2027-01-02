# src/space/AutoMovieGeometryGroundImprint.ts#AutoMovieGeometryGroundImprint.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` delegates to `src/internal/ground-imprint/prepareGroundImprint.ts#prepareGroundImprint`, pressing bodies into yielding height-lattice ground with Winkler load settlement, displaced-soil redistribution and repose sliding over time. It handles every admitted material, ground and contact set and reports invalid inputs as findings; it computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the time-indexed prepared ground, print changes, affected extents and load-sink reader are produced.
- Shape construction: Ground columns are sampled along a lattice and pressed only under the lower side of contact surfaces; displaced soil is redistributed beside prints subject to repose.
- Spatial queries: Contact triangles are projected onto the lattice columns they cover, sampling contacts densely enough that no point moves more than one spacing between presses.
- Coupling: Material compliance, depth, compression and repose couple the load settlement and soil conservation so volume is preserved in the stated sense.
- Numerical decisions: Settlement solves the Winkler sum in binary64 against compliance; impossible material numbers are errors and extreme loads reach firm ground as warnings.
- Approximation: Discrete lattice columns and finite contact sampling approximate continuous ground; the documented one-spacing sampling bound and warnings expose where thin bodies or steep slopes cannot be represented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call prepares the complete time-indexed ground once and returns a reader whose `at` and `sunk` queries reuse the built schedule; no module-level cache exists and inputs are not mutated.

- satisfied: true

# src/space/AutoMovieGeometryGroundImprint.ts#AutoMovieGeometryGroundImprint.IContact.surface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IContact.surface` declares the posed world triangle surface of a contact body at a film second, consumed by `src/internal/ground-imprint/prepareGroundImprint.ts#prepareGroundImprint` when pressing the ground. It must return the same vertices in the same order for each queried second; no mass or volume is computed by the contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the body's triangle surface at the requested second is supplied.
- Shape construction: The callback reports positions and indices for the body; preparation lowers only the lower side of those triangles into columns.
- Spatial queries: Preparation samples the callback at finitely many seconds spaced so no surface point advances more than a lattice spacing between presses.
- Coupling: Callback sampling times are coupled to ground lattice spacing to ensure continuous tracks.
- Numerical decisions: Returned positions and temperatures are binary64 metres evaluated by the caller; preparation consumes them without additional tolerance.
- Approximation: What the callback does and undoes within one sampling spacing is not detected; the contract tells callers to state such moves as separate contacts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is invoked only for needed press times during preparation and is not cached globally; callers may return fresh surfaces consistently.

- satisfied: true

# src/space/AutoMovieGeometryGroundImprint.ts#AutoMovieGeometryGroundImprint.IPrepared.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPrepared.at` declares reading the pressed ground at a film second, implemented through the prepared schedule from `src/internal/ground-imprint/prepareGroundImprint.ts#prepareGroundImprint`. It applies to every admitted second and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ground height rule with current pressed columns is returned for the requested second.
- Shape construction: The prepared lattice state is read at that second without rescanning contacts.
- Spatial queries: Queries interpolate or sample the prepared height lattice directly.
- Coupling: Pressed column depths and print schedule are coupled so `at` reflects all completed presses by that second.
- Numerical decisions: Column heights use binary64 interpolation between print rows; print times are the sampled contact times.
- Approximation: Ground between lattice columns uses the height-rule interpolation defined by the returned motion ground.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

All pressing work was performed once by `prepare`; repeated `at` calls reuse the prepared schedule with no rebuild and no hidden cache.

- satisfied: true

# src/space/AutoMovieGeometryGroundImprint.ts#AutoMovieGeometryGroundImprint.IPrepared.sunk

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPrepared.sunk` declares the per-contact vertical offset of a loaded body below its stated pose, implemented from `src/internal/ground-imprint/prepareGroundImprint.ts#prepareGroundImprint`. It returns zero outside the interval or without load and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the signed sink at a film second for one contact is produced.
- Shape construction: The offset is derived from the prepared load settlement schedule for that contact, not a body shape.
- Spatial queries: Reading takes the contact's scheduled settlement without spatial search.
- Coupling: Contact load compliance and print schedule are coupled so sink matches the ground depression under the body.
- Numerical decisions: Sink values use binary64 interpolation across the contact's rows; zero is exact outside the interval or without a load.
- Approximation: Sink is linearly interpolated between prepared press instants like the ground itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The closure reuses the prepared per-contact schedule on every call; no per-probe recomputation or global cache exists.

- satisfied: true
