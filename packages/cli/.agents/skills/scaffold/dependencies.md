# Dependencies

## One SDK release

In a new installation, give every SDK package one catalog whose ranges all equal `^` followed by the installing CLI's version, so a production cannot mix SDK releases whose contracts differ. Read the version when installing, not when building.

List every published SDK package in that catalog, read from the repository's manifests, so a new package needs no entry here.

Give a missing SDK entry in an existing catalog the installing version. Keep the starter READMEs' update steps in that order: raise the whole SDK catalog, install, then reinstall the scaffold.

## One source per third-party range

Offer in the default catalog each third-party package a starter depends on or an SDK package takes as a peer. Give it the range of the single repository catalog entry that names it. Fail the build when no entry or several distinct ranges name it, rather than choose one.

## Starter dependencies

Declare in the production starter what its own files and the launcher import, the SDK packages films use, and the browser and tools the production commands run, so a new production works after one install. A production adds the rest from its catalogs.

## Only the offered build policy

Copy the repository's build permissions only for packages the catalogs offer.

## Linked siblings

When a workspace takes SDK packages from local folders, fill a missing SDK entry with the sibling folder whose manifest carries that exact package name, under the same protocol, unless an override owns the name. Otherwise use the catalog range. Decide which names are the SDK's by the published list, never by their spelling.
