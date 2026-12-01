# Testing

## Cases

Open each case's doc comment with what it pins, then a numbered `Scenarios:` list.

## Assertions

Observe through the product's seams or its own output, and never replace globals or foreign methods in a test. Compare floating-point results within a stated tolerance, never by deep equality.

## Running

Locally, run only the cases a change affects as a partial experiment, all in one `pnpm test:esbuild --include x y z`. The full suite runs only in CI. Choose the cases as [validation](validation.md#tests) describes.
