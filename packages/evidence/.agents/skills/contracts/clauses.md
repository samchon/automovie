# Evidence configuration

## No rules for one production

Equal options require identical claims, exclusions and fixes across productions. Treat layers, folders and files as data. Correct false positives and negatives.

## Types only from the checker

Outside tests, import only types from `@wrtnlabs/evidence`. Load neither checker nor parsers during configuration.

## Compatible surface and one matcher

Preserve valid `AutoMovieEvidenceConfig.create` configurations and option types. Reject moved defaults and retired locations with the new path. Retest the single matcher against `EvidenceFileGlob` after each upgrade.

## Public proof on unrelated layouts

Test every admitted layout through `AutoMovieEvidenceConfig.create`. Assert assembled claims or checker reports for unfamiliar layers and folders, every stage exception and every layout error.
