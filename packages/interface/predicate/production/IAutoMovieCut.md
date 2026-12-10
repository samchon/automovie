# src/production/IAutoMovieCut.ts#IAutoMovieCut

## @evidence contracts/development/common.md#meaningful-documentation

Cut admission checks shot references, trim and transition bounds, and authored retained events and prop-channel continuity before a timeline is released.

## @evidence contracts/development/design.md#principled-representation

The success data holds the sequence and its computed output duration in seconds. A rejection keeps the authored path and value for each constraint found by its active gates.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Playback, capture and take extraction use the same admitted sequence. The editor retains runtime only where callers compare the shortened or retimed running time.
