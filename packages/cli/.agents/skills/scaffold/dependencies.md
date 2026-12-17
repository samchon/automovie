# Dependencies

## One SDK release

Give every SDK package one catalog whose ranges all equal `^` followed by the installing CLI's version. A production then cannot mix SDK releases whose contracts differ. Read the version when installing, not when building.

## One source per third-party range

Give each third-party dependency the range of the single repository catalog entry that names it. Fail the build when no entry or several distinct ranges name it, rather than choose one. A production then never sees the repository's catalog names.

## Only the scaffold's build policy

Copy the repository's build permissions only for packages the scaffold declares. The repository's policy for its own tools never reaches a production.

## Linked siblings

When a workspace links SDK packages from a local checkout, fill a missing SDK entry with a link to the sibling folder whose manifest carries that exact package name, unless an override owns the name. A sibling folder holding another package is not a match, so fall back to the catalog range.
