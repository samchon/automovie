# src/templates/AutoMovieArchetypeVesselHull.ts#AutoMovieArchetypeVesselHull.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeVesselHull.part` delegates once to `src/internal/templates/vessel-hull/declareVesselHull.ts#declareVesselHull`. The helper imports only `@automovie/interface`, public `AutoMovieArchetypePart` and public `AutoMovieArchetypeCoupling`. It names the hull body, control surfaces and propulsion occurrences, creates fixed or hinge/slide joints through the public part primitive, wires follows relations through the public coupling primitive, forwards deck and cabin sites and mooring and tether ports as refs to the body, and appends caller rig couplings unchanged. Duplicate public names are recorded as explicit variants.

No hull profile, control angle, propeller speed, sail area, oar travel, draft, buoyancy or clearance is evaluated here. The compiler, geometry and physics owners bind frames, compute motion and drag, ground the hull, evaluate masses and findings. `src/templates/vesselHull.test.ts` covers fixed and moving propulsion, control surfaces, named deck and cabin sites, mooring and tether ports and a faulty propulsion mount; the cases are written but not run in this revision.
