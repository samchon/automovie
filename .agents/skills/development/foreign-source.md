# Foreign source

## Method

Use established methods and published values when available. Never invent laws or placeholder values. When [researching](workflow.md#research) a method, study open-source implementations and their tests. Check what you adopt against our rules and tests.

## Licenses

Check each file's license before copying. Code licenses do not cover models, checkpoints, datasets or captures.

- Copy or port works under MIT, BSD, Apache-2.0, zlib, ISC, Boost, CC0 or in the public domain.
- For MPL, LGPL, GPL, AGPL and EPL, take only principles. Never copy source or port it line by line.
- For non-commercial, academic, source-available and unlicensed works, take only principles, never data or weights.

## References

Name and link every source, including papers, standards and datasets. Summarize what you used.

```ts
/** @reference [three.js](https://github.com/mrdoob/three.js): the softened step of its toon shading */
```

Put the tag on the code using the work in `src/internal/`, never a public declaration or caller. Move such code out of public declarations into `src/internal/`.

Open the source itself before you cite it. Delete a reference when its code goes.
