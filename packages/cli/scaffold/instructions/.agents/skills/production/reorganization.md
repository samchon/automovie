# Repairs and reorganization

## Repair owners

Finish the [round](../development/workflow.md#rounds) before repairing findings. Trace each failure to the first decision or mechanism that must change. Give the owner the affected passage, expected behavior, evidence and behavior to preserve. Include any observed result.

| Cause | Owner |
| --- | --- |
| Faithful staging exposes a story defect | [Author of the governing decision](../story/repair.md#where-a-decision-belongs) |
| Blocking, performance, camera, edit or sound obscures the beat | Film author |
| Wrong production declaration, asset or input | Author of that input |
| A check cannot bind its source or inputs | Check author |
| An export drops frames or changes picture or sound | Assembly author for production settings, package owner for a reproducible SDK failure |
| A viewer or capture cannot show the required evidence | [Instrument owner](../visual-debugging/capture.md#restoring-the-instrument) |
| Supported use fails or a general mechanism is missing | [SDK owner](../development/sdk.md#sdk-repairs) |
| Guidance caused the error | Production author for local decisions, scaffold owner for shipped production instructions, package owner for declaration guides |

For faulty guidance, include the passage and decision it caused. After repair, repeat the affected checks through the production and inspect dependent outputs and joins.

## Updating AutoMovie

Follow only the installation steps in the production or workspace `README.md` to refresh AutoMovie. Commit changes only with user authorization. For each locally edited page the refresh keeps and lists, compare it with the new version.

Preserve local decisions in `PROJECT.md` or a production skill. Restore the shipped version by removing the edited page and refreshing again only when authorized to remove it.

## Moving files

Keep the [source layout](../development/source-layout.md#source) folders and add subjects, disciplines, scenes and films within them. Reorganize only paths no installed stage selects by name.

Map old addresses to new owners. Update links, citations, commands and production consumers together, separately from content changes. Move test callers and fixtures in the [test-writing step](../development/workflow.md). Moved narrative records follow [closed passes](../story/repair.md#closed-passes).
