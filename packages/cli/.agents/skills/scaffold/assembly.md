# Assemble the scaffold

Edit `scaffold/`, never `generated/`. Add new files to Git before preparing the package so the scaffold includes exactly the tracked inputs.

Ship only what serves every production. Exclude repository machinery, tests of AutoMovie itself and unused fixtures.

Omit repository details such as the release version, license, private catalog names and unused build policies.

Fix failures at their source. Never ship instructions, settings or helpers that bypass failures or list passing cases.

Name each shipped root ignore file `_gitignore` and install it as `.gitignore`.

For the same version and target, produce identical bytes on every machine. [Verify the installation](verification.md).
