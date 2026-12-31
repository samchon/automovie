# Assemble the scaffold

Edit `scaffold/`, never `generated/`. Prepare only tracked inputs to produce the shipped scaffold files. When authorized, [register new files you own](../../../../../.agents/skills/pull-request/commits.md) before preparation. When Git writes are prohibited, leave new files unregistered and report the affected installation checks as pending.

Ship only what serves every production. Exclude repository machinery, tests of AutoMovie itself and unused fixtures.

Omit repository release version, license, private catalog names and unused build policies.

Fix failures at their source. Never ship instructions, settings or helpers that bypass failures or list passing cases.

Name each shipped root ignore file `_gitignore` and install it as `.gitignore`.

For the same version and target, produce identical bytes on every machine. [Verify the installation](verification.md).
