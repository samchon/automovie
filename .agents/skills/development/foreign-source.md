# Foreign source

## Method

Use established methods and published values when available. Never invent laws or placeholder values. When [researching](workflow.md#research) a method, study open-source implementations and their tests. Check what you adopt against our rules and tests.

## Licenses

Check each file's license before copying. Require separate coverage for models, checkpoints, datasets and captures.

- Copy or port works under MIT, BSD, Apache-2.0, zlib, ISC, Boost, CC0 or in the public domain.
- For MPL, LGPL, GPL, AGPL and EPL, take only principles. Never copy source or port it line by line.
- For non-commercial, academic, source-available and unlicensed works, take only principles, never data or weights.

## References

Name and link every source, including papers, standards and datasets. Summarize what you used.

```ts
/** @reference [three.js](https://github.com/mrdoob/three.js/blob/dev/src/renderers/shaders/ShaderChunk/gradientmap_pars_fragment.glsl.js) uses smoothstep to soften the toon shading transition. */
```

Put the tag on the code using the work in `src/internal/`, never a public declaration or caller. Move such code out of public declarations into `src/internal/`.

Open the source itself before citing it. Remove the reference when you remove the code that uses it.
