# Generation

## One source per installed path

Assemble an installation from the instruction layer, the production or workspace layer and the shared skills the instruction layer names. Refuse two sources that claim one path. Letting a later layer win would hide the collision and ship whichever source loaded last.

A workspace member receives only its production layer. It reads instructions and catalogs from the workspace root, so it ships neither.

## A closed set of tokens

Normalize line endings to LF, then replace only the tokens the scaffold defines. Resolve each token from the installation kind and the name, never from the installing machine.

A path token is spelled from the production root. A workspace member sits three folders below the workspace root, so its skills path climbs three levels. Use a path token only in a file at the production root.

Admit the name before substituting it. It becomes a folder segment, so trim it and refuse a segment that a supported file system rejects.

## Shared skills from a rebuilt copy

A [placeholder](../../../../../.agents/skills/scaffold-prompting/SKILL.md#shared-skills) names a repository skill item. The build copies every named item into the generated folder and rebuilds that folder whole on each run, so an item no placeholder names any longer cannot ship. Installation reads only the copy.

## Source notes, not samples

Remove authored source notes from instruction Markdown only outside fenced code. Track fences as CommonMark does: a fence closes only on a marker of the same character that is at least as long. A sample that shows a note keeps it.

Keep one blank line where a removed note stood between blank lines, so the paragraphs around it stay separate.

## Deterministic enumeration

List files in UTF-16 code-unit order, never by locale collation. Skip tooling folders, compiler output and links, which would pull in a local build or files from outside the scaffold. The skip goes by file name, so an authored `.js`, `.cjs`, `.mjs` or `.d.ts` starter file never ships. Write starters in TypeScript.
