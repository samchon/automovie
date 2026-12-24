# Foreign source

## Evidence

Use the established method for each problem where one exists, and invent none in its place. Where an open-source implementation exists, cite the implementation and tests that the [optimization](../optimization/SKILL.md) research read for each domain algorithm, solver and numerical coefficient, with its revision and source location. Authored proportions such as half a width need no citation.

If evidence for a law is missing, record the gap, leave the unsupported behavior unavailable and continue independent work. Never invent a provisional value.

The Human research skill states the evidence for Human laws and calibrations instead. They cover the body, face, limbs, skin and the garment fitting services of `@automovie/human`, and no cloth material law.

## Licenses

Before copying or porting a file, check the license of that exact file. A code license does not cover the models, checkpoints, datasets or captures its project uses.

| License | Permitted use |
| --- | --- |
| MIT, BSD, Apache-2.0, zlib, ISC, Boost, CC0 or public domain | Copy or port the source with its [citation](#citations). |
| MPL-2.0, LGPL, GPL, AGPL or EPL | Learn the method only. Never copy the source or port it line by line. |
| Non-commercial, academic, source-available or none | Learn the method only. Never copy the source or port it line by line, and take no data or weights. |

Write no license text in the code. Never write a notice document by hand at a package root, where it falls out of step with the code. When one is wanted, generate it from the code with a build script.

## Citations

Write every citation of an outside source, such as an open-source implementation, paper, standard or measured dataset, as a `@reference` tag with one source per tag. Never cite a source in a comment's prose or with `@see`.

Name the repository of an open-source work in its tag. Identify every source as [evidence](#evidence) requires, then state what the declaration takes from it and where it departs from it:

```ts
/**
 * @reference three.js r187 (MIT), src/renderers/shaders/ShaderChunk/gradientmap_pars_fragment.glsl.js: the step softened by the screen derivative; https://github.com/mrdoob/three.js
 */
```

Open the source before writing or moving its tag. Delete a citation that no code follows.

### Placement

Put the tag in the JSDoc of the declaration in `src/internal/` that implements the cited method or holds the cited value, so both change together. Write it there even when the declaration needs no other comment. In a test or an executable, put it on the declaration that holds the cited value.

Never put the tag on a declaration that `src/index.ts` exports, on a member of one or on a caller. When an exported declaration holds the cited logic or value itself, move that code to `src/internal/` with its tag. When another package implements the cited behavior, put the tag there. Document on the exported declaration only the behavior its caller relies on.
