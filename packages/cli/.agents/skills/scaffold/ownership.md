# Separate production settings from SDK behavior

The production owns its dependency versions and every scaffold file except `AGENTS.md` and `.agents/**`. Within those instructions, [preserve every user addition and edit](installation.md#reinstall).

Provide each SDK behavior through an exported package function, plugin, preset or CLI command.

Keep AutoMovie imports out of a production's `vite.config.ts`. Have commands apply page requirements through Vite's API.

Read configuration as the production's tool does so customizations survive.
