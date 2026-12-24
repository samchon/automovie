# Document layout

Create only the locations used.

| Location | Contents |
| --- | --- |
| `docs/instructions/*.md` | Requirements, discovery findings, source limits and delegated choices |
| `docs/instructions/subject-<subject>.md` | Facts of one subject without settings or a brief |
| `docs/body/brief/<domain>/<subject>.md` | Facts of one subject, short route |
| `docs/body/settings/<domain>/<subject>.md` | Facts of one subject, long route |
| `docs/body/settings/outline/index.md` | Domain and file links, no facts |
| `docs/body/treatments/NNN-event.md` | Events, causes, effects and reveals |
| `docs/body/scripts/NNN-part/NNN-episode.md` | Draft scenes and dialogue grouped by release |
| `docs/body/screenplay/<film>/NNN-<scene>.md` | Final text of one scene |
| `docs/research/index.md`, `docs/research/<discipline>/<topic>.md` | The source index and each study |
| `references/`, ignored `references/private/` | Retained originals, private where rights are unconfirmed |
| `docs/acceptance/<output>.md`, `docs/acceptance/catalog.md` | Acceptance records |
| Ignored `docs/review/draft/<layer>/<relative-file>.md` | Unit reviews |
| Ignored `docs/review/draft/<layer>/verdict/index.md` | Findings, decisions and verdict of a pass |

Use one screenplay folder per delivered video. Its path determines the [film name](../development/source-layout.md#scenes-and-films). For long work, use `docs/body/screenplay/<film>/NNN-part/NNN-episode/NNN-<scene>.md`. Files play in the order of their numbers.
