# Document layout

## Documents

Create only the locations used. Commit instructions, manuscripts, working records and acceptance records. Keep draft reviews local and identify their inputs.

| Location | Contents |
| --- | --- |
| `docs/instructions/*.md` | Requirements, discovery findings, source limits, delegated choices and subject records without settings or a brief |
| `docs/body/settings/<domain>/<subject>.md` | One subject's facts per file |
| `docs/body/settings/outline/index.md` | Domain and file links, no facts |
| `docs/body/brief/<domain>/<subject>.md` | Short brief, one subject per file |
| `docs/body/treatments/NNN-event.md` | Events, causes, effects and reveals |
| `docs/body/scripts/NNN-part/NNN-episode.md` | Draft scenes and dialogue grouped by release, with part indexes |
| `docs/body/screenplay/<film>/NNN-<scene>.md` | Final audiovisual text for one scene |
| `docs/research/index.md` | The source index |
| `docs/research/<discipline>/<topic>.md` | Laws, limits and measurable targets for practices and styles |
| `docs/work/<assignment>.md` | One assignment's [working record](../development/workflow.md#working-record) |
| `references/` | Retained research originals that are permitted copies |
| Ignored `references/private/` | Retained originals with unconfirmed rights |
| `docs/acceptance/<output>.md` | The output's tracked acceptance record |
| `docs/acceptance/catalog.md` | The catalog's accepted cases |
| Ignored `docs/review/draft/<layer>/<relative-file>.md` | Unit reviews |
| Ignored `docs/review/draft/<layer>/verdict/index.md` | Findings, author decisions and verdict for the entire pass |

Number treatment files in event order without subfolders. Use one screenplay folder per delivered video. Its path determines the [film name](../development/source-layout.md#source). Order scene files by number. For long work, use `docs/body/screenplay/<film>/NNN-part/NNN-episode/NNN-<scene>.md`.

Keep project context in `PROJECT.md` and generation requests in [media records](../production/media-records.md).

A part can be an act, a release block or another division suited to the format. An episode can hold a sequence of a continuous film without forcing an episodic release. Narrative partition and [source organization](../development/source-layout.md) are separate choices.

## Canon records

Give each settings or brief subject one file in its domain. Its production-relative path identifies the subject across scenes and films. Use H1 for the subject, H2 for facets and anchored H3s for facts and decisions. Cite the fact by path and [anchor](layers/notation.md#identities).

Without settings or a brief, keep each subject record, including commissioned appearance, in `docs/instructions/subject-<subject>.md`. Preserve user-fixed interpretations. Embed commissioned canon references from `media/diffusion/images/<domain>/`. Report conflicts and resolve them at their owner.

### Scene elements

<!-- @reference The opening of [Knives Out](https://rian-johnson.com/pdfs/knives-out.pdf#page=2) describes the rooms along Fran's route. [ScreenSkills](https://www.screenskills.com/skills-checklists/scripted-film-and-tv/props-department/standby-props-skills/) covers prop continuity. [Movie Magic Scheduling](https://mms-docs.ep.com/Elements/ManagingElements.html) tracks named elements across scenes. -->

Identify places, people, props and groups in the [opening state](layers/notation.md#opening-state) or on entry. Link each recorded subject. Name a scene-local instance only when the action tracks it. A house key and spare key may share a design but change hands separately. Describe other dressing and crowds collectively.

Keep identities stable across changes of holder, appearance or camera. Instructions own shared subjects on routes without canon layers.

## Intake of existing work

Keep the supplied revision and identify it by revision or retained reference. Record requirements, fixed quotations and reinterpretation limits in instructions. Follow the chosen route for adaptations.

For fixed text, copy each scene verbatim to its screenplay file and record the source span. Refer unclear boundaries or missing text to the user.
