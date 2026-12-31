# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.of

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`of` delegates to `src/internal/primitives/contact/declareContactOf.ts#declareContactOf` through the public namespace. The helper switches on the authored shape discriminant and copies the frame, dimensions, holes and roles into interface surface descriptors; the only arithmetic is the authored symbolic `0.5 * thickness` radius for a ledge and `-0.5 * depth` seat frame offset, both emitted as `IExpression` nodes rather than evaluated. Common `material`, `holds`, `bears`, `project` and `when` fields are copied only when present by `src/internal/primitives/contact/contactWithOptions.ts#contactWithOptions`. No surface projection, bounds, validity check or fallback occurs here; `@automovie/geometry` builds and validates the leaf sites and the compiler reports findings. The public file imports only `@automovie/interface` and its own `contact/` helpers. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks every shape and common field; `src/primitives/physics/contact.test.ts#contact symbolic binding keeps site geometry, holds, dimensions and faults` checks symbolic binding and compiler findings.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.grip

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`grip` delegates to `src/internal/primitives/contact/declareContactGrip.ts#declareContactGrip`, which forwards the frame and symbolic length/radius through `contactInput` into the same `declareContactOf` shape mapping. It emits the span with its width and the open turn about `+X` without measuring or validating; geometry builds the line surface and reports ranges. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks the declaration and `src/primitives/physics/contact.test.ts#contact symbolic binding keeps site geometry, holds, dimensions and faults` checks the compiled symbolic span.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.handle

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`handle` delegates to `src/internal/primitives/contact/declareContactHandle.ts#declareContactHandle`, mapping the frame, length and radius into the `handle` span without the open turn default. No dimension is evaluated or repaired; geometry and the compiler own the resulting line surface and findings. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks the exact declaration.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.edge

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`edge` delegates to `src/internal/primitives/contact/declareContactEdge.ts#declareContactEdge`, forwarding the frame and length into a zero-radius span without checking its sign or length. Geometry and the compiler build the line and report invalid lengths. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks a sharp edge and `src/primitives/physics/contact.test.ts#contact symbolic binding keeps site geometry, holds, dimensions and faults` checks a negative length reaches the compiler finding.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.ledge

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ledge` delegates to `src/internal/primitives/contact/declareContactLedge.ts#declareContactLedge`, forwarding frame, length and thickness into the `ledge` shape mapping. Its radius is the symbolic `0.5 * thickness` expression emitted unchanged; no thickness evaluation or range check occurs. Geometry owns the surface and the compiler reports faults. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks the symbolic radius expression.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.round

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`round` delegates to `src/internal/primitives/contact/declareContactRound.ts#declareContactRound`, forwarding the frame, radius and optional thickness into the `round` shape mapping with the open turn about `+Y`. Thickness is copied only when authored and no circle or surface geometry is computed here. Geometry builds the patch or rim and the compiler validates dimensions. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks a round rim declaration.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.pad

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`pad` delegates to `src/internal/primitives/contact/declareContactPad.ts#declareContactPad`, forwarding the frame and width/depth into the rectangle patch mapping. No width, depth or hold is computed or defaulted beyond the shape's empty hold set; geometry and the compiler own the resulting patch and findings. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks the exact declaration.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.seat

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`seat` delegates to `src/internal/primitives/contact/declareContactSeat.ts#declareContactSeat`, forwarding the frame, width and depth into the `seat` shape mapping. The front-edge offset is emitted as the symbolic `-0.5 * depth` `IExpression` in the interface surface frame, never evaluated locally. Geometry places the seat patch and records findings. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks the symbolic seat frame.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.point

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`point` delegates to `src/internal/primitives/contact/declareContactPoint.ts#declareContactPoint`, forwarding the frame and common options into a point surface. It adds no size, projection or validation; geometry and the compiler own the site. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks the exact point declaration.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.opening

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`opening` delegates to `src/internal/primitives/contact/declareContactOpening.ts#declareContactOpening`, mapping frame, width, height and optional depth to the opening span or rectangle shape. It copies width and height and includes depth only when stated; no aperture check or geometry is computed. Geometry builds the opening and the compiler reports invalid dimensions. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks shallow and deep openings.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.mouth

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`mouth` delegates to `src/internal/primitives/contact/declareContactMouth.ts#declareContactMouth`, forwarding the frame, symbolic radius and optional thickness to the circular passage mapping with the open turn about `+Y`. No radius, thickness or rim is solved here; geometry owns the patch and compiler reports faults. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` and `src/primitives/physics/contact.test.ts#contact symbolic binding keeps site geometry, holds, dimensions and faults` check the declaration and a negative radius finding.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.wear

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`wear` delegates to `src/internal/primitives/contact/declareContactWear.ts#declareContactWear`, selecting the rectangle or circle patch from the authored width/depth or radius and forwarding it through `contactInput`/`declareContactOf`. No dimension is derived or validated; geometry builds the patch and compiler reports faults. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks both patch choices.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.rest

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`rest` delegates to `src/internal/primitives/contact/declareContactRest.ts#declareContactRest`, passing the authored frame and rectangle or round patch geometry unchanged into the word `rest` mapping. Geometry owns the compiled support surface and the compiler reports dimensions. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` and `src/primitives/physics/contact.test.ts#contact symbolic binding keeps site geometry, holds, dimensions and faults` check both geometries and compiled fields.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.top

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`top` delegates to `src/internal/primitives/contact/declareContactTop.ts#declareContactTop`, forwarding the rectangle or circle patch into the `top` shape without measuring or validating. Geometry evaluates the patch and compiler reports faults. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks both patch forms.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.inside

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`inside` delegates to `src/internal/primitives/contact/declareContactInside.ts#declareContactInside`, forwarding the authored rectangle or circle patch into the `inside` shape. No cavity, floor or hold is calculated; geometry owns the resulting surface and compiler reports faults. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks both patch forms.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.tip

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`tip` delegates to `src/internal/primitives/contact/declareContactTip.ts#declareContactTip`, mapping the authored frame into a point surface with no derived position or projection. Geometry resolves placement and the compiler owns findings. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks the declaration.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.face

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`face` delegates to `src/internal/primitives/contact/declareContactFace.ts#declareContactFace`, forwarding the rectangle or circle patch into the `face` shape without fitting or measuring a face. Geometry owns the face surface and compiler reports findings. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks both patch forms.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.mount

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`mount` delegates to `src/internal/primitives/contact/declareContactMount.ts#declareContactMount`, mapping the authored frame to a point surface without snapping or evaluating placement. Geometry and the compiler own placement, mirroring and findings. `src/primitives/physics/contact.test.ts#contact sites follow mirrored uses and a rotated parent frame` checks a mount under mirrored and rotated occurrences, and `src/primitives/physics/contact.test.ts#contact bears carries a bending load limit on a solid round bar` uses a mount as the bar site.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.bears

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`bears` delegates to `src/internal/primitives/contact/declareContactBears.ts#declareContactBears`, returning `{ rupture, root }` from the authored fields unchanged. It computes no section modulus, lever arm or breaking force; `packages/geometry/src/internal/part-model/leafSiteBears.ts` validates the solid round bar and computes the load, and the compiler reports findings. `src/primitives/physics/contact.test.ts#contact bears carries a bending load limit on a solid round bar` checks the independent breaking-load value; `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` checks the record and its common site preservation.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeContact.ts#AutoMovieArchetypeContact.way

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`way` delegates to `src/internal/primitives/contact/declareContactWay.ts#declareContactWay`, mapping the authored frame, width, height and depth into the through-passage rectangle surface and site sizes. No passage polygon, clearance or gating is computed here; geometry and the compiler evaluate the passage and findings. `src/primitives/physics/contact.test.ts#contact typed sites map every shape with authored defaults and preserved common fields` and `src/primitives/physics/contact.test.ts#contact symbolic binding keeps site geometry, holds, dimensions and faults` check the declaration and compiled sizes.

- satisfied: true
