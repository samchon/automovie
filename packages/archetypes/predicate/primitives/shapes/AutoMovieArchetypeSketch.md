# src/primitives/shapes/AutoMovieArchetypeSketch.ts#AutoMovieArchetypeSketch.section

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`section` delegates once to `src/internal/primitives/sketch/declareSketchSection.ts#declareSketchSection`, which returns the Interface section `{ station, outline }` and adds `curve` only when authored. Station, outline knots/arcs and curve parameters pass unchanged as bound values; no section sampling, interpolation or validation occurs here. Geometry's construction/drawing loft code evaluates the section and curves, and the compiler reports findings at authored paths.

`src/primitives/shapes/sketch.test.ts#sketch builders preserve payloads and symbolic stations` is a written symbolic payload case; it has not been run.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeSketch.ts#AutoMovieArchetypeSketch.loft

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`loft` calls only `src/internal/primitives/sketch/declareSketchLoft.ts#declareSketchLoft`. It wraps the authored section list in one `outer` loop with the Interface `level` axis when omitted and forwards a supplied axis unchanged. No interpolation, smoothing, curve expansion or meshing runs in the primitive; Geometry owns those calculations when compiling the drawing form.

`src/primitives/shapes/sketch.test.ts#sketch builders preserve payloads and symbolic stations` and `#sketch loft, bevel and tube compile high drawings in rotated and mirrored uses` are written structural, symbolic and compiled drawing cases; they remain unexecuted here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeSketch.ts#AutoMovieArchetypeSketch.sweep

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`sweep` delegates once to `src/internal/primitives/sketch/declareSketchSweep.ts#declareSketchSweep`, returning the Interface `{ type: "sweep", sweep }` with the authored spine, correspondence and stations unchanged. It computes no spine frames, section transport or closure. Geometry and the drawing compiler own sweep evaluation and findings.

`src/primitives/shapes/sketch.test.ts#sketch builders preserve payloads and symbolic stations` is the written payload check; it has not been run.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeSketch.ts#AutoMovieArchetypeSketch.revolve

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`revolve` delegates once to `src/internal/primitives/sketch/declareSketchRevolve.ts#declareSketchRevolve`, emitting `{ type: "revolve", profile }` with the optional arc included unchanged when authored. It performs no rotation, arc tessellation or solid-of-revolution calculation; Geometry owns those operations.

`src/primitives/shapes/sketch.test.ts#sketch builders preserve payloads and symbolic stations` checks full and quarter revolution payloads; it is written but not executed here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeSketch.ts#AutoMovieArchetypeSketch.bevel

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`bevel` delegates once to `src/internal/primitives/sketch/declareSketchBevel.ts#declareSketchBevel`, returning the Interface `{ type: "bevel", ...box }` with authored width, height, depth and inset unchanged. It cuts no edges and checks no bounds; Geometry owns the edge-cut construction and invalid-size findings.

`src/primitives/shapes/sketch.test.ts#sketch builders preserve payloads and symbolic stations` and `#sketch loft, bevel and tube compile high drawings in rotated and mirrored uses` are written payload and compiled mesh cases; neither ran here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeSketch.ts#AutoMovieArchetypeSketch.padded

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`padded` calls only `src/internal/primitives/sketch/declareSketchPadded.ts#declareSketchPadded`, wrapping the authored dimensions, axis, end round, corner radius and crown in the Interface `padded` form unchanged. No corner fitting, clamp or mesh generation occurs locally; Geometry owns rounding, crown construction and constraint findings.

`src/primitives/shapes/sketch.test.ts#sketch builders preserve payloads and symbolic stations` is a written payload case; execution is pending.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeSketch.ts#AutoMovieArchetypeSketch.tube

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`tube` delegates once to `src/internal/primitives/sketch/declareSketchTube.ts#declareSketchTube`, returning `{ type: "tube", ...tube }` with authored start, runs, radius and setback unchanged. It computes no bends, tangents or run intersections; Geometry owns tube construction and reports impossible runs.

`src/primitives/shapes/sketch.test.ts#sketch builders preserve payloads and symbolic stations` and `#sketch loft, bevel and tube compile high drawings in rotated and mirrored uses` are written structural and compiled cases; they have not been run.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeSketch.ts#AutoMovieArchetypeSketch.cage

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`cage` delegates once to `src/internal/primitives/sketch/declareSketchCage.ts#declareSketchCage`, which returns the authored Interface `IAutoMoviePartCage` declaration unchanged. It does not validate vertex keys, faces, sharp edges, deviation or topology; the compiler and Geometry subdivision-cage path own those checks and surface generation.

`src/primitives/shapes/sketch.test.ts#sketch cage, web and cover construct surface declarations unchanged` checks the declaration is preserved verbatim; it is written and unexecuted.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeSketch.ts#AutoMovieArchetypeSketch.web

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`web` calls only `src/internal/primitives/sketch/declareSketchWeb.ts#declareSketchWeb`, returning the bound Interface web declaration unchanged. Attached port references, optional offsets, material look, conditions, closure and smooth flags pass through untouched; no line evaluation, offset application or mesh construction occurs in the primitive. The compiler and Geometry web/assembly path resolve and build it.

`src/primitives/shapes/sketch.test.ts#sketch cage, web and cover construct surface declarations unchanged` is a written case with a symbolic offset; it has not been run.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeSketch.ts#AutoMovieArchetypeSketch.cover

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`cover` calls only `src/internal/primitives/sketch/declareSketchCover.ts#declareSketchCover`, returning the authored cover declaration unchanged with its part names, meridian count, look and conditions. No meridian sampling, sector matching or surface calculation occurs here; Geometry owns cover generation from the named sectors.

`src/primitives/shapes/sketch.test.ts#sketch cage, web and cover construct surface declarations unchanged` is the written declaration-preservation case; it is not executed here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeSketch.ts#AutoMovieArchetypeSketch.group

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`group` delegates once to `src/internal/primitives/sketch/declareSketchGroup.ts#declareSketchGroup`, returning `{ type: "group", bodies }` with the authored body forms and offset/turn/reach placement values unchanged. It performs no local transform composition or body merging; Geometry owns grouped drawing placement and form construction.

`src/primitives/shapes/sketch.test.ts#sketch builders preserve payloads and symbolic stations` checks a grouped body payload; it has not been run.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeSketch.ts#AutoMovieArchetypeSketch.mesh

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`mesh` delegates once to `src/internal/primitives/sketch/declareSketchMesh.ts#declareSketchMesh`, returning the Interface `{ type: "mesh", mesh }` with the authored positions, indices, normals, UVs and skin arrays unchanged. It does not validate indices, rewrite winding or normalize buffers; Geometry and the compiler own mesh validation, drawing and findings.

`src/primitives/shapes/sketch.test.ts#sketch builders preserve payloads and symbolic stations` and `#sketch faulty mesh payload passes unchanged and reports a finding` are written valid and faulty payload cases; they remain unexecuted.

- satisfied: true
