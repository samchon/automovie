# Evidence configuration

## No rules for one production

Add no claim, exclusion or folder for one production or story. A rule applies to every production that selects the same option, and a story's own layers, folders and files arrive as data. When a true citation is refused or a false one passes, correct the rule for every production.

## Types only from the checker

Outside tests, import only types from `@wrtnlabs/evidence`, so that creating a configuration never loads the checker or its parsers.

## Compatible surface and one matcher

A later release accepts every configuration an earlier one accepted through `AutoMovieEvidenceConfig.create` and its option types. A moved default or a retired location is refused by an error that names the new path, never read as empty. File patterns match as the checker's `EvidenceFileGlob` does: after upgrading it, run the test that compares the two, and add no second matcher.

## Public proof on unrelated layouts

A test passes the promise through `AutoMovieEvidenceConfig.create` and asserts the assembled claims or the checker's report on them, with a layer and a folder no code names, each stage exception and each layout error. The documented behavior holds on every layout the option types admit.
