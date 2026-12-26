# src/geometry/surface/AutoMovieGeometryViewAxisJet.ts#AutoMovieGeometryViewAxisJet.fixed

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`fixed`, `fixed`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `fixed` (src/geometry/surface/AutoMovieGeometryViewAxisJet.ts:19) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`fixed`, `fixed`) was read in full. Method: the jet of fixed directions with a differentiated origin. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometryViewAxisJet.test.ts, 'builds fixed frame jets, reparameterizes by coordinate and copies parallel axis declarations across scales', calls `fixed` through the public namespace across scales `1e-2`, `1`, `1e2` and rotated frame axes.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxisJet.ts#AutoMovieGeometryViewAxisJet.parameter

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`parameter`, `AutoMovieGeometryViewParameter.inverseJet`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `parameter` (src/geometry/surface/AutoMovieGeometryViewAxisJet.ts:31) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`parameter`, `AutoMovieGeometryViewParameter.inverseJet`) was read in full. Method: 2nd-order chain rule (`f' * (ds/du)`, `f'' * (ds/du)^2 + f' * (d2s/du2)`) reparameterizing each frame component into a root or angle coordinate (`parameter.ts`), passing through `jet` unchanged when `coordinate === undefined` and returning `null` when `inverseJet` has no reading at `station`. Holds no constants above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometryViewAxisJet.test.ts, 'builds fixed frame jets, reparameterizes by coordinate and copies parallel axis declarations across scales', calls `parameter` through the public namespace across scales `1e-2`, `1`, `1e2` for `undefined`, in-domain root coordinate, and out-of-domain (`null`) stations.

- satisfied: true
