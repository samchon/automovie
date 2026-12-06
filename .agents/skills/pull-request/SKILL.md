---
name: pull-request
description: Opens, updates and merges automovie pull requests when authorized.
---

# Pull request

Use this workflow when the user or a delivery mandate authorizes the action. A request to open a pull request includes committing and pushing its changes. Leave version bumps, tags and releases to the maintainer.

## Opening a pull request

Create a `<type>/<scope>` branch from `master` in the current checkout and stage only paths you own. Commit as `<type>(<scope>): <imperative lowercase subject>` once [type checking](../development/testing/SKILL.md#type-checking) clears the staged files. Push the branch and open the pull request against `master`.

### Body

State the intent, scope, deferred work, local verification and skipped checks in the opening body.

Write pull requests, issues and comments under the [writing rules](../prompting/documentation.md). Save each text as UTF-8, pass the file with `--body-file` and read back the published text.

## Updating a pull request

Record later fixes and each [self-review](../review/SKILL.md) round in a `COMMENT` review, with findings attached to the lines they concern.

While the current head's `test.yml` runs, prepare and commit the next batch locally. Push only after that run finishes and its full log is available for review.

## Merging

When CI is monitored, verify the required checks on the exact head. In an issue campaign, complete the [overall self-review](../review/SKILL.md#overall-self-review) on that head.

Dispatch [merge.yml](../../../.github/workflows/merge.yml) from `master` with the pull request number. It runs `pnpm format`, commits formatting changes, and squash-merges the exact resulting head.

Squash-merge through GitHub directly only for a documentation-only pull request.

The workflow uses the `FORMAT_MERGE_TOKEN` repository secret so normal CI runs after its pushes. Give the token repository contents write and pull requests read access.

Honor branch protection and report any block. After a merge, check out `master` and run `git pull --ff-only`.
