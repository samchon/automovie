# Place declarations

Declare what the author controls: dimensions, supports, openings, links, relations between pieces, required clear space, authored frames and choices. The compiler derives the rest. These rules hold in this package and in a production, including for a place that fails a check.

Every public function returns declarations only and works for every thing the caller supplies without a changed number.

## What belongs here

Give general capability in this package. Finished and furnished places stay in productions.

| Owner | What belongs to it instead |
| --- | --- |
| `@automovie/archetypes` | Things with joints, ports, contact sites and a pose, including doors, windows, lift cars, vehicles, furniture and plants |
| `@automovie/motions` | Actions, their timing and the instant at which a staged place changes |
| `@automovie/interface` | The authoring types and shared data contracts |
| `@automovie/compiler` and its engine packages | Layout, bounds, support, fit, wall cuts, route search, clearance, findings, reuse and drawing |

- In shipped source, import only `@automovie/interface`.
- Never name `@automovie/archetypes` in a manifest, type, test or example here. The caller binds things to places through the types of `@automovie/interface`.
- Move the place functions of `@automovie/archetypes` into this package together with their tests in one change that deletes them there, under [Replace a declaration](#replace-a-declaration).
- Delete the evidence statements of a moved function with its old source. Write new ones from the new source after its tests pass, and copy none.

### Places and things

Tell a place from a thing by what a shot does with it, never by its size. The contents of a place keep separate identities among its floors, routes and openings. A thing moves as one body with joints and a pose. For a subject that is both, such as a railway carriage and its compartments, write two declarations and never one type.

## What a primitive or template never holds

- A search, packing, fit, support, clearance, reachability or sight check
- A measured or assumed size of a supplied thing
- A store, callback, compiled value, local draw or fallback
- A branch or default for one room type, era, culture, product or film

## Recognize a hidden calculation

Never perform a calculation or work around an engine defect in a declaration, directly or through helpers. Declare the dimension, relation, opening, link or required clear space, and fix the defect in the package that owns it.

Trace every call from the function, including helpers, tables, callbacks and nested templates, and check that each passes [faulty values](#faulty-values) through.

When a change to a supplied thing, the ground or a neighbor can change the result, declare the relation instead. For example, a running sum of appliance widths puts the next appliance inside a wider one that the caller supplies. Declare that each appliance stands beside the previous one.

Delete a hidden calculation whole, and never move one place's formula or data into the compiler.

## State each fact once

- Place a piece by a frame or by a relation, never by both. Enter coordinates only when no relation expresses the intent.
- Refer to a named support, opening or stop. A copied position stays behind when its source moves.
- Leave a size to its owner. A place states its rooms and openings, and a supplied thing states its own bounds.

## Faulty values

Pass every authored value and reference through unchanged, even a value outside its limit. The compiler then draws the rest of the place beside the finding. A value corrected beforehand leaves it nothing to report.

- Never throw for an authored value, and never drop, move or replace a piece to hide a fault.
- Leave a thing absent only when a missing or invalid input makes it impossible. The finding must name that input.
- Let an invalid count build none of its group. Never round or raise it.
- Leave a strict refusal to the caller, who states it at admission.

## Replace a declaration

Choose the clearer contract, also when it breaks a public name or signature. Switch every caller, test and page in the same change, and leave no alias, second entry or adapter for an older caller. Keep each use of the older declaration, or retire it with a reason.

## When a capability is missing

Never ask the compiler, an engine package or `@automovie/interface` for a feature, type or option made for one place, such as a wall rule for one castle. Moving with a body, changing during a shot, having another up direction and holding air or water are conditions that any place can meet. Never write a variant of a template for one of them. Report the law that the place lacks to the compiler owner as a general capability.

1. Describe the outcome by frames, areas, volumes, openings, links and relations. Name no kind of place.
2. Attach the declaration and one of an unlike place that needs the same law. If none exists, generalize the description.
3. Accept the law only when a third declaration written afterward compiles without an engine change.

Until that law exists, keep the declaration as the place should be. The compiler builds the nearest place and names what it misses. Never replace the missing law by a calculation or a provisional value, even temporarily.
