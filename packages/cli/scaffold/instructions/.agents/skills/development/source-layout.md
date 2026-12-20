# Source layout

## Source

Pair each source module by path with the document it realizes.

| Location | Owns |
| --- | --- |
| `src/entities/<kind>/<subject>/` | One subject |
| `src/composition/scenes/<film>/<scene>/` | One scene file's composition |
| `src/composition/scenes/catalog/<module>/` | Module case for review catalog |
| `src/composition/films/<film>.ts` | One film |
| `src/composition/films/catalog.ts` | The review catalog, never delivered |
| `src/laws/<discipline>/` | Reusable action, model and environment declarations and authored design data |
| `src/interactions/<discipline>/` | A relation shared by several film scenes |
| `src/consequences/` | Commissioned effects and sound cues |
| `src/*.ts` | Page entries, capture subject list and film selector |
| `src/executable/` | Production entry points such as `check.ts` |
| `src/integrations/<provider>/` | Code for an adopted provider or local tool |
| `test/features/<source path>/` | Unit tests of the source at the same path |
| `public/` | Small fixed browser inputs |

Create folders only for modules the production uses.

### Entities

`<kind>` is `cast`, `crowds`, `props`, `sets`, `cameras` or `lights`. Keep the public `<Subject>.ts` class and its fragments in the subject's folder.

### Scenes and films

A scene realizes its screenplay file, sections and beats.

A film owns scene order, transitions, titles and subtitles. A direct 3D film also owns its camera response and grade, its sound list and its loudness record. A film's delivered render implements the [delivery profile](../production/project-context.md#the-delivery-profile), while a channel render follows its receiver's input contract.

Register every film in `src/composition/films/index.ts`. Derive `<film>` from its path under `docs/body/screenplay/` by replacing `/` with `--`, and `<scene>` from its file name without `.md`. Keep the film's media in `media/automovie/<film>/` under [media records](../production/media-records.md).

A catalog case is a function or public method its implementation module exports. It takes the parameters of the behavior or entity state it exhibits.

### Laws, interactions and consequences

Keep a custom action in its scene while only that scene uses it, and a custom model family in its entity while only that entity uses it. Put reusable declarations and custom primitives in `src/laws/<discipline>/`. Leave domain algorithms and physical calculations to the compiler.

A relation stays in its scene until a second scene, a catalog case included, uses it.

Split `src/consequences/` into `effects/` for outcome effects and `sound/` for outcome sound cues.

### Hosts, commands and integrations

Maintain the production's own commands here. Use the installed `automovie` CLI for scaffold scripts.

`src/integrations/<provider>/` realizes the `docs/prompts/` generation requests for an adopted provider, such as a video-generation service. No film or scene calls it, because generation stays outside deterministic playback.

Record each adopted host or integration and its authority in [project context](../production/project-context.md).

Keep public setup and sample environment variables in the runtime `README.md` and `.env.example`, and secrets in the ignored `.env`.

### Records to code

| Domain | Becomes |
| --- | --- |
| Cast, crowds, props and sets | Entities of the same kind |
| Cinematography | Camera and light entities, and the film's look |
| World rules | Outcomes the screenplay decides under them |
| Sound palettes | Each shot's sound description |
| Weather and atmosphere | A set's state by story day |

For a generated film, carry each shot's sound description into its video requests. Derive ambience from the set's state when the commission includes sound.

A generated film carries its look in the video prompts' shared description. A direct 3D film carries it in its entities' detail materials and its grade.

## Imports

Import down this list. Tests may import any source folder.

1. Hosts and commands
2. Films
3. Scenes
4. Consequences and interactions
5. Entities
6. Laws
7. Installed packages

Relate subjects by role in interactions. Subjects never import one another. Films order scenes, so scenes never import one another.

## Files

Export one declaration named after each production module's file. Preserve the entry points required by the scaffold, tests and installed hosts. Split by responsibility.

Code that every production would need belongs in the installed packages, never in a production folder.

Add no production-specific rule to the lint configuration.
