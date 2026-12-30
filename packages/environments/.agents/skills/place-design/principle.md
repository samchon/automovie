# Place declarations

Return only declarations from public functions. Let callers replace supplied objects without changing numbers in the function.

In this package and in productions, declare the author's dimensions, frames, choices, supports, openings, links, placement relations and clearance requirements. Leave derived results to the compiler even when a check fails.

## What belongs here

Keep reusable spatial relations in this package and finished sets in productions.

| Owner | Responsibility |
| --- | --- |
| Object declaration package | Objects with joints, ports, contact sites and poses |
| `@automovie/motions` | Actions, timing and the instant a staged place changes |
| `@automovie/interface` | Authoring types and shared data contracts |
| `@automovie/compiler` and the engines | Layout, bounds, support, fit, wall cuts, routing, clearance, findings and reuse |
| `@automovie/render` | Drawing |

Use `@automovie/interface` types to bind supplied objects. In shipped source, import from no other package.

Keep the object declaration package out of this package's manifest, types, tests and examples.

### Places and things

Classify a subject by its role in the shot, regardless of size. Declare a place when its contents need separate identities among floors, routes and openings. Declare a thing when it moves as one body with joints and a pose.

Give a subject with both roles separate declarations and types for the moving body and its interior.

## What a primitive or template never holds

Exclude all of the following from declarations and helpers.

- Searches, packing, clipping and checks of fit, support, clearance, collision, reachability or sight
- Measured or assumed dimensions of supplied objects
- Stores, callbacks, compiled values, local random draws and fallbacks
- Branches or defaults specific to a room type, era, culture, product or film

## Recognize a hidden calculation

Trace calls through helpers, tables, callbacks and nested templates. Map authored data to public fields, keys and relations under the [call restrictions](files.md). Preserve [faulty values](#faulty-values). Never solve a spatial relation or evaluate a constraint locally, even with one formula.

If changing a supplied object, ground or neighbor changes a result, declare the relation. Express adjacency through references without summing widths.

Remove the entire local calculation. Fix defects in the package that owns the calculation. Keep formulas and data specific to one place out of the compiler.

## State each fact once

- Choose either a relation or a frame for each piece. Use a frame only when no relation expresses the intent.
- Refer to supports, openings and stops by name so moving one also moves its dependents.
- Declare room and opening dimensions in the place. Keep object bounds with the supplied object.

## Faulty values

Pass authored values and references to the compiler unchanged, including out-of-range values. Do not throw an exception for an authored value or conceal a fault by omitting, moving or replacing a piece.

Pass an invalid count through without rounding it or raising it to a minimum. Require the compiler to report it and build no members of that group.

Require the compiler to retain every piece it can build and name the missing or invalid input in each finding.

Leave strict refusal to the caller at admission.

## Replace a declaration

Choose the clearer contract even if a public name or signature changes. Preserve each use or record why it was retired.

Migrate all production callers and documentation with the declaration. Leave no alias, parallel entry or adapter for the old contract. Migrate test callers and fixtures in the root workflow's test-writing step of the same change.

## When a capability is missing

[Report the missing spatial law](capabilities.md) when no existing declaration expresses the required relation. Keep the intended declaration without a provisional value or local workaround.
