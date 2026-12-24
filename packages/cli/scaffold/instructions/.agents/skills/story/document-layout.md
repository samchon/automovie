# Document layout

## Documents

Create only the locations used.

| Location | Contents |
| --- | --- |
| `docs/instructions/*.md` | Requirements, discovery findings, source limits and delegated choices |
| `docs/body/settings/<domain>/<subject>.md` | Facts of one subject |
| `docs/body/settings/outline/index.md` | Domain and file links, no facts |
| `docs/body/brief/<domain>/<subject>.md` | Facts of one subject, short route |
| `docs/body/treatments/NNN-event.md` | Events, causes, effects and reveals |
| `docs/body/scripts/NNN-part/NNN-episode.md` | Draft scenes and dialogue grouped by release |
| `docs/body/screenplay/<film>/NNN-<scene>.md` | Final text of one scene |
| `docs/research/index.md`, `docs/research/<discipline>/<topic>.md` | The source index and each study |
| `references/`, ignored `references/private/` | Retained originals, private where rights are unconfirmed |
| `docs/acceptance/<output>.md`, `docs/acceptance/catalog.md` | Acceptance records |
| Ignored `docs/review/draft/<layer>/<relative-file>.md` | Unit reviews |
| Ignored `docs/review/draft/<layer>/verdict/index.md` | Findings, decisions and verdict of a pass |

Use one screenplay folder per delivered video. Its path determines the [film name](../development/source-layout.md#scenes-and-films). For long work, use `docs/body/screenplay/<film>/NNN-part/NNN-episode/NNN-<scene>.md`. Files play in the order of their numbers.

## Canon records

Give each settings or brief subject one file, with H1 for the subject, H2 for facets and anchored H3s for facts and decisions. Cite a fact by path and [anchor](notation.md#identities). Without settings or a brief, keep each subject's record, including commissioned appearance, in `docs/instructions/subject-<subject>.md`.

Embed commissioned canon references from `media/diffusion/images/<domain>/`.

### Scene elements

<!-- @reference The opening of [Knives Out](https://rian-johnson.com/pdfs/knives-out.pdf#page=2) describes the rooms along Fran's route. [ScreenSkills](https://www.screenskills.com/skills-checklists/scripted-film-and-tv/props-department/standby-props-skills/) covers prop continuity. [Movie Magic Scheduling](https://mms-docs.ep.com/Elements/ManagingElements.html) tracks named elements across scenes. -->

Identify places, people, props and groups in the [opening state](notation.md#opening-state) or on entry, and link each recorded subject. Name every instance the action tracks: a house key and a spare key may share a design but change hands separately. Describe other dressing and crowds collectively. Keep an identity through changes of holder, appearance or camera.

## Intake of existing work

Keep the supplied revision and identify it. Record its requirements, fixed quotations and reinterpretation limits in the instructions.

Copy a fixed text verbatim, one scene per screenplay file, and record each scene's source span. Refer unclear boundaries or missing text to the user.
