# Environment templates

## Primitive composition

The template composes public primitives and other templates by one relation under [Write a template](../place-design/templates.md). It names every thing that it takes from the caller and supplies none.

Its body stands and calls as [the files](../place-design/templates.md#place-the-files) require.

## No hidden calculation

Its entire call path passes the [hidden calculation test](../place-design/principle.md#recognize-a-hidden-calculation).

## Feature promise test

Test the finished place in use: its supports, passages and openings in each state they promise, with the required load and approach. Cover two unlike sets of supplied things, an absent optional thing, and [occurrences](../place-design/occurrences.md) added, removed and replaced by key. Leave the isolated behavior of a primitive to the primitive's tests.
