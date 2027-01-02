# Foreign source

## Method

Use established methods and published values when available. Never invent laws or placeholder values. When [researching](workflow.md#research) a method, study open-source implementations and their tests. Check what you adopt against our rules and tests.

## Licenses

Check each file's license before copying. Require separate license coverage for models, checkpoints, datasets and captures.

- Copy or port works under MIT, BSD, Apache-2.0, zlib, ISC, Boost, CC0 or in the public domain.
- For MPL, LGPL, GPL, AGPL and EPL, take only principles. Never copy source or port it line by line.
- For non-commercial, academic, source-available and unlicensed works, take only principles, never data or weights.

## References

Open each source before citing it. In the implementing code's JSDoc in `src/internal/`, use `@reference` to name and link each paper, standard, dataset or source implementation and summarize what the code uses. Move referenced code out of public declarations and never tag a caller. Never cite a skill as a source. Remove the reference with the code that uses it.
