# src/primitives/shapes/AutoMovieArchetypeOutline.ts#AutoMovieArchetypeOutline.rectangle

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`rectangle` delegates once to `src/internal/primitives/outline/declareOutlineRectangle.ts#declareOutlineRectangle`. The helper imports only `@automovie/interface`, the public `AutoMovieArchetypeMeasure` and the public outline namespace type. It distinguishes the authored corner forms and emits four ring entries, using `Measure` expressions for symbolic half sizes, corner arc centres and radii; it performs no evaluation, arc sampling or geometric solving. The compiler/Geometry outline consumer (`@automovie/geometry` model form and part-model loft/extrusion paths) evaluates the ring, builds solids and reports invalid outlines.

`src/primitives/shapes/outline.test.ts#outline rectangle rounds uniform, named and two-axis corners` and `#outline faulty dimensions pass unchanged to compiler findings` are the written valid and faulty cases, with symbolic outline sizes also covered by `#outline arc binds symbolic ellipse sizes and compiles a rounded plate`. They were not run here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeOutline.ts#AutoMovieArchetypeOutline.oval

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`oval` calls only `src/internal/primitives/outline/declareOutlineOval.ts#declareOutlineOval`, which returns one Interface elliptic arc entry with the authored middle or origin default, half extents expressed through symbolic `Measure.product`, and fixed full-circle angles. No tessellation, elliptic point evaluation or tolerance exists here; `@automovie/geometry` owns those calculations when compiling the extrusion or plate.

`src/primitives/shapes/outline.test.ts#outline bore clears its circle while an oval hole leaves material inside it` and `#outline arc binds symbolic ellipse sizes and compiles a rounded plate` are written cases for the ellipse ring in plates; they have not been executed in this review.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeOutline.ts#AutoMovieArchetypeOutline.polygon

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`polygon` delegates once to `src/internal/primitives/outline/declareOutlinePolygon.ts#declareOutlinePolygon`. It emits one `touch: "face"` elliptic arc with the authored side count, symbolic apothem half across, and start/end angles built as `Measure` difference/ratio/sum expressions. It computes no trigonometric coordinates and performs no tessellation; Geometry expands and evaluates the arc and controls its flat orientation.

`src/primitives/shapes/outline.test.ts#outline polygon gives an exact hexagon and the round control stays inside its circle` is the written volume and extent case. It is unexecuted here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeOutline.ts#AutoMovieArchetypeOutline.bore

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`bore` delegates once to `src/internal/primitives/outline/declareOutlineBore.ts#declareOutlineBore`. The helper returns one full-circle arc with symbolic radius half the authored diameter, the authored middle or origin and `touch: "face"`; it adds no offset factor or clearance tolerance. Geometry owns exact arc sampling and validates openings when the containing extrusion is compiled.

`src/primitives/shapes/outline.test.ts#outline bore clears its circle while an oval hole leaves material inside it` checks the authored bore against an oval control in a written plate case. It has not been run here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeOutline.ts#AutoMovieArchetypeOutline.arc

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`arc` delegates once to `src/internal/primitives/outline/declareOutlineArc.ts#declareOutlineArc`. It maps authored width and height to symbolic half-axis radii, carries the middle, from/to angles, segments and touch unchanged, and returns one ring entry. No angle conversion, tessellation, normalization or clamping occurs in the primitive; Geometry and the compiler bind and evaluate the arc.

`src/primitives/shapes/outline.test.ts#outline arc binds symbolic ellipse sizes and compiles a rounded plate` compiles symbolic dimensions at two fixed values and checks the rounded plate bounds and polygon volume interval. It is written but not run.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeOutline.ts#AutoMovieArchetypeOutline.mirror

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`mirror` calls only `src/internal/primitives/outline/declareOutlineMirror.ts#declareOutlineMirror`, returning the Interface `IAutoMovieModelOutlineMirror` marker with the authored axis and optional symbolic line position unchanged. The helper does not duplicate, transform or close points; Geometry's outline expansion applies the mirror law to the preceding half ring.

`src/primitives/shapes/outline.test.ts#outline mirror closes a half outline into a whole plate and mirrors with its use` checks the closed diamond volume and a mirrored occurrence; it is a written case and remains unexecuted here.

- satisfied: true
