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
| `src/examples/` | Starter worked beats, imported by no film |
| `src/*.ts` | Page entries and capture subject list |
| `src/executable/` | Production entry points such as `check.ts` |
| `src/integrations/<provider>/` | Code for adopted providers or local tools |
| `test/features/<source path>/` | Unit tests mirroring source paths |
| `public/` | Small fixed browser inputs |

### Entities

`<kind>` is `cast`, `crowds`, `props`, `sets`, `cameras` or `lights` (`cast` holds every acting subject regardless of body). Build cameras, lights and film look from cinematography records; hold weather and atmosphere as set state by story day.

### Scenes and films

A film owns scene order, transitions, titles and subtitles; a direct 3D film also owns camera response, grade, sound list and loudness record. Register every film in `src/composition/films/index.ts`, deriving `<film>` from its `docs/body/screenplay/` path (`/` -> `--`) and `<scene>` from its filename without `.md`. Export each catalog case as a parameterized function from its implementation module.

### Laws, interactions and consequences

Keep custom actions in their scene, custom model families in their entity and relations in their scene until reused by a second consumer, then move them to `src/laws/<discipline>/` or `src/interactions/<discipline>/`. Place custom primitives in `src/laws/<discipline>/`.

### Integrations

`src/integrations/<provider>/` runs `docs/prompts/` generation requests outside deterministic playback; no film or scene imports it. Record each integration and authority in [project context](../production/project-context.md), setup in `README.md`, sample variables in `.env.example` and secrets in gitignored `.env`.

## Imports

Import strictly downward (tests may import any source folder); subjects never import one another, and scenes never import one another:

1. Hosts and commands
2. Films
3. Scenes
4. Consequences and interactions
5. Entities
6. Laws
7. Installed packages

## Files

Export one declaration matching the filename except where a registry or host entry requires other exports, preserve host-required entry points and add no production-specific lint rules.
