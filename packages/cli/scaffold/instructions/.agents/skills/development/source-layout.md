# Source layout

## Source

Pair each source module by path with the document it realizes.

| Location | Owns |
| --- | --- |
| `src/entities/<kind>/<subject>/` | One subject |
| `src/composition/scenes/<film>/<scene>/` | One scene file's composition |
| `src/composition/scenes/catalog/<module>/` | Module case for the review catalog |
| `src/composition/films/<film>.ts` | One film |
| `src/composition/films/catalog.ts` | The review catalog, never delivered |
| `src/laws/<discipline>/` | Reusable action, model and environment declarations and authored design data |
| `src/interactions/<discipline>/` | A relation that several scenes use |
| `src/consequences/effects/`, `src/consequences/sound/` | Commissioned outcome effects and sound cues |
| `src/examples/` | The starter's worked beats, imported by no film |
| `src/*.ts` | Page entries and the capture subject list |
| `src/executable/` | Production entry points such as `check.ts` |
| `src/integrations/<provider>/` | Code for an adopted provider or local tool |
| `test/features/<source path>/` | Unit tests of the source at the same path |
| `public/` | Small fixed browser inputs |

### Entities

`<kind>` is `cast`, `crowds`, `props`, `sets`, `cameras` or `lights`. `cast` holds every subject that acts, whatever its body.

Build cast, crowds, props and sets from the records of the same domain, and cameras, lights and the film's look from cinematography. Hold weather and atmosphere as a set's state by story day.

### Scenes and films

A film owns scene order, transitions, titles and subtitles. A direct 3D film also owns its camera response and grade, its sound list and its loudness record.

Register every film in `src/composition/films/index.ts`. Derive `<film>` from its path under `docs/body/screenplay/` by replacing `/` with `--`, and `<scene>` from its file name without `.md`.

A catalog case is a function or public method its implementation module exports. It takes the parameters of the behavior or entity state it exhibits.

### Laws, interactions and consequences

Keep a custom action in its scene, a custom model family in its entity and a relation in its scene until a second one uses it. Then move it to `src/laws/<discipline>/` or `src/interactions/<discipline>/`. Put custom primitives in `src/laws/<discipline>/`.

### Integrations

`src/integrations/<provider>/` realizes the `docs/prompts/` generation requests for an adopted provider. No film or scene calls it, because generation stays outside deterministic playback.

Record each integration and its authority in [project context](../production/project-context.md). Keep public setup in the runtime `README.md`, sample environment variables in `.env.example` and secrets in the ignored `.env`.

## Imports

Import down this list. Tests may import any source folder.

1. Hosts and commands
2. Films
3. Scenes
4. Consequences and interactions
5. Entities
6. Laws
7. Installed packages

Subjects never import one another, and scenes never import one another.

## Files

Export one declaration named after each production module's file, and preserve the entry points the installed hosts require. Add no production-specific rule to the lint configuration.
