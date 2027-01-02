# Pull requests

Apply only the steps covered by the user's request and keep drafts private. When asked to open a pull request, commit and push its changes unless the user restricts those steps. Leave version bumps, tags and releases to the maintainer.

When opening or updating a pull request or pushing a branch would trigger checks, trigger them only when the [workflow](../development/workflow.md) permits verification or the user directs otherwise.

## Opening

In the main checkout, branch `<type>/<scope>` from the target, `master` unless the user specifies otherwise, and open against that target. Use `<type>(<scope>): <imperative lowercase subject>` for the title and squash subject.

In the opening body, state the intent, scope, deferred work, local verification, reproduction steps and any skipped checks, workflows or steps.

## Updating

Report later fixes and each [self-review](../review/SKILL.md) round. When authorized to post reviews, use a `COMMENT` review with findings attached to the lines they concern.

Continue independent work under the [workflow](../development/workflow.md) while CI runs. For an authorized push, identify the range `<base>..<sha>` ending at the candidate commit.

- For an existing remote topic branch, use its current head as the base.
- For the first push, confirm the remote topic branch is absent without inferring absence from a failed lookup, and use the merge base of the candidate and the current remote target branch.

Apply these conditions to the range.

- For an existing branch, require all workflows on its remote head except `website.yml` to finish with full logs available, unless the user orders immediate pushes of verified batches during earlier CI runs.
- Require the latest applicable [shared watch pass](../development/testing/running.md#type-checking) to show no errors in the range's code, and check unimported package modules in the range.
- Verify every commit in the range [resolves at HEAD](commits.md#check-before-committing).

For an authorized Markdown-only range, skip the workflow and watch conditions and push as soon as the workflow permits it and every commit resolves. Keep all merge requirements.

In the same command as `git push <remote> <sha>:refs/heads/<branch>`, confirm the remote topic head and its runs. For a first push, confirm the branch is still absent and the target SHA unchanged.

For a Markdown-only range, also confirm that `git diff --name-only <base> <sha>` and each commit in the range show only Markdown changes.

If the base or branch state changes, reassess the range before pushing.

Report out-of-scope defects or optimizations to the user. When authorized, file follow-up issues with verified causes and measurements and reference them in the pull request.

## Merging

1. Verify that all required checks and reviews pass on the pull request head, confirming its head SHA and passing [CI runs](../development/testing/running.md#ci).
2. Skip formatting for a Markdown-only pull request. Otherwise, when authorized to dispatch [format.yml](../../../.github/workflows/format.yml), run `gh workflow run format.yml --ref <branch>` and wait for it to succeed.
3. Read the head SHA again. If it changed only by the `format.yml` commit on top of the verified step-1 head, the step-1 checks stand because that push starts no pull request CI. If any other commit landed, inspect the diff and verify required checks and reviews on the new head before merging.
4. When authorized, squash-merge the verified head with `gh pr merge <number> --squash --match-head-commit <sha>` or a merge tool that checks the head SHA. Honor branch protection and report any block.
5. After merging, preserve unfinished work when returning to the target branch and updating it with `git pull --ff-only`. Delete branches only with user authorization.
