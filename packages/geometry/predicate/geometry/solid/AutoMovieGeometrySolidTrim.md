# src/geometry/solid/AutoMovieGeometrySolidTrim.ts#AutoMovieGeometrySolidTrim.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `solidTrimCreate`, `solidFootOf`, `AutoMovieGeometrySplineCurve.{interpolate,evaluate}`, `solidTrimSelfCrossing`, `measureTuplePlanarArea`, `placeInRing`, `solidDomainJet1`, `solidRibbonFromJet`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `create` (src/geometry/solid/AutoMovieGeometrySolidTrim.ts:61) is decided solely by the supplied surface, landmark points, chart guesses and tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `solidTrimCreate`, `solidFootOf`, `AutoMovieGeometrySplineCurve.{interpolate,evaluate}`, `solidTrimSelfCrossing`, `measureTuplePlanarArea`, `placeInRing`, `solidDomainJet1`, `solidRibbonFromJet`) was read in full. Method: projects each landmark to its surface foot (`solidFootOf`, `SOLID_FOOT_STEPS = 60`, `20` domain halvings), interpolates a periodic cubic B-spline chart loop (`>= 4` landmarks, diagnostic `level: 5`), checks simplicity and metric regularity on a `SOLID_TRIM_DENSITY = 16`-sample-per-span polygon (Sederberg et al. 2008), and returns `inside` and `ribbon` readers. Violated counts, non-finite/negative tolerance, failed feet, self-crossings or degenerate charts return `{ trim: null, diagnostics }`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidOperations.test.ts` across unrelated scales (`0.5`, `4`) and rotated 3D planes (verifying `inside` and `ribbon`), plus refusals on `< 4` landmarks, `NaN` tolerance and self-crossing loops.

- satisfied: true
