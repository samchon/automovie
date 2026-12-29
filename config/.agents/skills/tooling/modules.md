# Config modules

Keep executable entry points outside Config. Export plain functions with unprefixed names.

Write sources that Node and Vite can load directly.

- Include `.ts` in relative value imports.
- Declare no `enum` or value `namespace`.

## Comparison helpers

Add a helper only if it is pure, independent of other packages' code and used by at least two packages.
