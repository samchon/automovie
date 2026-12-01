# Testing

## Cases

Open each case's doc comment with what it pins, then a numbered `Scenarios:` list.

## Assertions

Observe through the product's seams or its own output, and never replace globals or foreign methods in a test. Compare floating-point results within a stated tolerance, never by deep equality.

## Running

Locally, run only the affected cases, all in one invocation so they compile once:

```bash
pnpm test:esbuild --include x y z
```

Each term selects the cases whose names contain it, for example `handling_shared_carton` or `sport_aquatic_`. Never run the full suite locally; CI runs it.
