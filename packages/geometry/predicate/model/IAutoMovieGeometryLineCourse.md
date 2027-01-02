# src/model/IAutoMovieGeometryLineCourse.ts#IAutoMovieGeometryLineCourse.IContact.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IContact.at` declares the point lookup along one contact arc of a laid line; the implementing values are produced by `src/internal/model-lines/joinCourse.ts#joinCourse` and its course construction behind `AutoMovieGeometryModel.layLine`. It evaluates the line's contact at a normalized share of its length and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the contact point at the requested share is produced.
- Shape construction: The contact arc is prepared from the line stops and slack by the course builder; `at` evaluates that arc directly.
- Spatial queries: No spatial query is performed; position is a direct arc interpolation.
- Coupling: Point and tangent readers are coupled to the same arc frame, radius and turn so both agree.
- Numerical decisions: Arc interpolation uses binary64 radius, turn and angle interpolation; share domain is as defined by the contact record.
- Approximation: Contact geometry follows the declared round-body arc; no extra tessellation beyond the line course construction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The contact record retains its prepared arc parameters once; repeated `at` calls reuse them with no hidden cache.

- satisfied: true

# src/model/IAutoMovieGeometryLineCourse.ts#IAutoMovieGeometryLineCourse.IContact.tangent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IContact.tangent` declares the unit-direction lookup along one contact arc, implemented by the same line-course records from `src/internal/model-lines/joinCourse.ts#joinCourse`. It returns the contact tangent at a normalized share and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the unit direction at the requested share is produced.
- Shape construction: The tangent derives directly from the arc's radius/axis and turn interpolation, not a rebuilt curve.
- Spatial queries: No spatial query is performed.
- Coupling: Tangent and point share the same arc angle law so the tangent follows the contact path.
- Numerical decisions: Direction components use binary64 trigonometry/rotation from the contact's declared frame and angle.
- Approximation: The unit tangent is exact for the circular arc representation; no extra approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The contact record reuses its prepared arc frame across tangent calls with no hidden cache.

- satisfied: true
