---
name: pull-request
description: Opens, updates and merges automovie pull requests when authorized.
---

# Pull request

Use this workflow when the user or a delivery mandate authorizes the action. A request to open a pull request includes committing and pushing its changes. Leave version bumps, tags and releases to the maintainer.

## Opening a pull request

Create a `<type>/<scope>` branch from `master` in the current checkout and stage only paths you own. Commit as `<type>(<scope>): <imperative lowercase subject>` once [type checking](../development/validation.md#type-checking) clears the staged files. Push the branch and open the pull request against `master`.

### Body

In the opening body, explain the intent, scope, deferred work, local verification and skipped checks.

Write pull requests, issues and comments under the [writing rules](../prompting/documentation.md). Save each text as UTF-8, pass the file with `--body-file` and read back the published text.

## Updating a pull request

Record later fixes and each [self-review](../review/SKILL.md) round in a `COMMENT` review, with findings attached to the relevant lines. For a change to documents or skills only, review only its diff.

While the current head's `test.yml` runs, prepare and commit the next batch locally. Push only after that run finishes and its full log is available for review.

## Merging

Before squash-merging:

- run `pnpm format`;
- when CI is monitored, confirm the required checks passed on the exact head;
- in an issue campaign, complete an [overall self-review](../review/SKILL.md#overall-self-review) on that head.

Honor branch protection and report any block. After a merge, check out `master` and run `git pull --ff-only`.
