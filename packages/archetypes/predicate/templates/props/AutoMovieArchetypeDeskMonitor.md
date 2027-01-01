# src/templates/props/AutoMovieArchetypeDeskMonitor.ts#AutoMovieArchetypeDeskMonitor.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` passes `params` to `src/internal/templates/desk-monitor/device-forms/declareDeskMonitorPart.ts#declareDeskMonitorPart`. The helper reads `DESK_MONITOR_REFERENCE` directly and merges build overrides with `MONITOR_BUILD`. The single screen uses `DESK_MONITOR_LAYOUT`. The dual stand replaces the base sizes and mass and supplies the screen gap. Counted groups declare the crossbar and additional panels, each with its own button and inlet. Geometry expands the groups and evaluates the symbolic panel positions and joint limits.

- satisfied: true
