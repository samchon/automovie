# Source layout

## Source

Match each source module path to the document it realizes.

| Location | Owns |
| --- | --- |
| `src/entities/<kind>/<subject>/` | One subject |
| `src/composition/scenes/<film>/<scene>/` | One scene file's composition |
| `src/composition/scenes/catalog/<module>/` | Module case for the review catalog |
| `src/composition/films/<film>.ts` | One film |
| `src/composition/films/catalog.ts` | Review catalog, never delivered |
| `src/laws/<discipline>/` | Reusable action, model and environment declarations and authored design data |
| `src/interactions/<discipline>/` | Multi-scene relations |
| `src/consequences/effects/`, `src/consequences/sound/` | Commissioned outcome effects and sound cues |
| `src/examples/` | Sample beats and a furnished room, imported by no film |
| `src/*.ts` | Page entries and capture subject list |
| `src/executable/` | Production entry points, including `check.ts` |
| `src/integrations/<provider>/` | Code for adopted providers or local tools |
| `test/features/<source path>/` | Unit tests mirroring source paths |
| `public/` | Small fixed browser inputs |

### Entities

Use `cast`, `crowds`, `props`, `sets`, `cameras` or `lights` for `<kind>`. Put all actors in `cast` regardless of body.

Build cameras, lights and look from cinematography records. Keep weather and atmosphere as set state by story day.

### Scenes and films

Set scene order, transitions, titles and subtitles in the film. For direct 3D, also set camera response, grade, sound list and loudness record there.

Register every film in `src/composition/films/index.ts`. Name `<film>` from the folder path under `docs/body/screenplay/` by replacing `/` with `--`, and name `<scene>` from the scene filename without `.md`.

Export each catalog case as a parameterized function from its implementation module.

### Laws, interactions and consequences

| Declaration | First consumer | From the second consumer |
| --- | --- | --- |
| Custom action | Scene | `src/laws/<discipline>/` |
| Custom model family | Entity | `src/laws/<discipline>/` |
| Relation | Scene | `src/interactions/<discipline>/` |
| Custom primitive | `src/laws/<discipline>/` | Same location |

### Integrations

Run generation requests from `docs/prompts/` in `src/integrations/<provider>/` outside deterministic playback. Never import an integration into films or scenes.

- Record each integration and its authority in [project context](../production/project-context.md).
- Document setup in `README.md` and sample variables in `.env.example`.
- Store secrets in gitignored `.env`.

## Imports

Import strictly downward. Never import one subject from another or one scene from another. Allow tests to import any source folder.

1. Hosts and commands
2. Films
3. Scenes
4. Consequences and interactions
5. Entities
6. Laws
7. Installed packages

## Files

Export one declaration matching the filename except where a registry or host entry requires other exports. Preserve host-required entry points.

Add no production-specific lint rules.
