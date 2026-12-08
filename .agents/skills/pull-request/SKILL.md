---
name: pull-request
description: Opens, updates and merges automovie pull requests when authorized.
---

# Pull request

Use this workflow when the user or a delivery mandate authorizes the action. A request to open a pull request includes committing and pushing its changes. Leave version bumps, tags and releases to the maintainer.

## Opening a pull request

Create a `<type>/<scope>` branch from `master` in the current checkout and stage only paths you own. Commit as `<type>(<scope>): <imperative lowercase subject>`. Push the branch and open the pull request against `master`.

### Body

State the intent, scope, deferred work, local verification and skipped checks in the opening body.

Write pull requests, issues and comments under the [writing rules](../prompting/documentation.md). Pipe UTF-8 text to `--body-file -` and read back the published text.

## Updating a pull request

Record later fixes and each [self-review](../review/SKILL.md) round in a `COMMENT` review, with findings attached to the lines they concern.

While the current head's `test-run.yml` runs, prepare and commit the next batch locally. Push only after that run finishes and its full log is available for review.

## Merging

When CI is monitored, verify the required checks on the exact head. In an issue campaign, complete the [overall self-review](../review/SKILL.md#overall-self-review) on that head.

1. Dispatch [format.yml](../../../.github/workflows/format.yml) on the pull request branch with `gh workflow run format.yml --ref <branch>` and wait for it to succeed. Skip this step for a documentation-only pull request. The workflow runs `pnpm format` and pushes any diff as `style: format workspace` with `GITHUB_TOKEN`, so pull request CI does not re-run.
2. Squash-merge the pull request with `gh pr merge <number> --squash` or the pull request merge tool so `master` push workflows, including website deployment, run normally. Honor branch protection and report any block.
3. Check out `master` and run `git pull --ff-only`.
