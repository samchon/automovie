# Dependencies

## One SDK release

In a new installation, give every SDK package one catalog whose ranges all equal `^` followed by the installing CLI's version, so a production cannot mix SDK releases whose contracts differ. Read the version when installing, not when building.

Give a missing SDK entry in an existing catalog the installing version. Keep the starter READMEs' update steps in that order: raise the whole SDK catalog, install, then reinstall the scaffold.

## One source per third-party range

Give each third-party dependency the range of the single repository catalog entry that names it. Fail the build when no entry or several distinct ranges name it, rather than choose one.

## Only the scaffold's build policy

Copy the repository's build permissions only for packages the scaffold declares.

## Linked siblings

When a workspace links SDK packages from a local checkout, fill a missing SDK entry with a link to the sibling folder whose manifest carries that exact package name, unless an override owns the name. Otherwise use the catalog range.
