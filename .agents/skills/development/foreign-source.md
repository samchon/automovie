# Foreign source

## Method

Use an established method and its published values where they exist. Never invent a law or a placeholder value. Study open-source implementations and their tests before writing your own, and check what you take against our rules and tests.

## Licenses

Check the license of the exact file before copying it. The license of a project's code does not cover its models, checkpoints, datasets or captures.

- **Copy or port:** MIT, BSD, Apache-2.0, zlib, ISC, Boost, CC0 and public domain.
- **Take only the principle:** MPL, LGPL, GPL, AGPL and EPL. Never copy the source or port it line by line.
- **Take only the principle, and no data or weights:** non-commercial, academic, source-available and unlicensed works.

## References

Name each outside work, papers, standards and datasets included, with its link and roughly what was taken:

```ts
/** @reference [three.js](https://github.com/mrdoob/three.js): the softened step of its toon shading */
```

Put the tag at the code in `src/internal/` that uses the work, never on a public declaration or a caller. If a public declaration holds that code, move the code to `src/internal/`.

Open the source itself before you port or cite it, and never rely on memory. Delete a reference when its code goes.
