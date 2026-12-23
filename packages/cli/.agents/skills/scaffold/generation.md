# Generation

## One source per installed path

Assemble an installation from the instruction layer, the production or workspace layer and the shared skills the instruction layer names. Refuse two sources that claim one path. Letting a later layer win would hide the collision and ship whichever source loaded last.

A workspace member receives only its production layer. It reads instructions and catalogs from the workspace root, so it ships neither.

## A closed set of tokens

Replace CRLF line endings with LF, then replace only the tokens the scaffold defines.

A path token is spelled from the production root, so use one only in a file at the production root. Compute it from the member's own folder.

Use the package name only where npm reads it, and admit it by npm's own rule. Write the folder's name, in its own script, where people read it.

## Shared skills from a rebuilt copy

A [placeholder](../../../../../.agents/skills/scaffold-prompting/SKILL.md#shared-skills) names a repository skill item. The build copies every named item into the generated folder and rebuilds that folder whole on each run, so an item no placeholder names any longer cannot ship. Installation reads only the copy. A placeholder that names no skill fails the build.

## Source notes, not samples

Remove authored source notes from instruction Markdown only outside fenced code. Track fences as CommonMark does: a fence closes only on a marker of the same character that is at least as long.

Keep one blank line where a removed note stood between blank lines, so the paragraphs around it stay separate.

## Deterministic enumeration

Ship exactly the files Git tracks. The build writes their list, and an installation reads only that list, so a local tool's output never ships and an authored file of any kind does. Add a new file to Git before preparing the package.

List files in UTF-16 code-unit order, never by locale collation.
