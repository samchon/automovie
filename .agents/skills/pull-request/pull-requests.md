# Pull requests

Apply only the steps covered by the user's request. Keep a draft for the user private. When asked to open a pull request, commit and push its changes unless the user restricts those steps. Leave version bumps, tags and releases to the maintainer.

When opening or updating a pull request or pushing a branch would trigger checks, do so only when the [workflow](../development/workflow.md) permits verification. Honor the user's explicit timing instructions.

## Opening

In the main checkout, branch `<type>/<scope>` from the target, `master` unless the user specifies otherwise. Open against that target. Use `<type>(<scope>): <imperative lowercase subject>` for the title and squash subject.

In the opening body, state the intent, scope, deferred work, local verification and reproduction steps. List skipped checks, workflows and steps.

## Updating

Report later fixes and each [self-review](../review/SKILL.md) round. When authorized to post reviews, use a `COMMENT` review with findings attached to the lines they concern.

Continue independent work under the [workflow](../development/workflow.md) while CI runs. For an authorized push, identify the range `<base>..<sha>` ending at the candidate commit.

- For an existing remote topic branch, use its current head as the base.
- For the first push, confirm the remote topic branch is absent. Never infer absence from a failed lookup. Use the merge base of the candidate and the current remote target branch.

Apply these conditions to the range.

- For an existing branch, require all workflows on its remote head except `website.yml` to finish with full logs available, unless the user orders immediate pushes of verified batches during earlier CI runs.
- Require the latest applicable [shared watch pass](../development/testing/running.md#type-checking) to show no errors in the range's code. Check unimported package modules in the range.
- Verify every commit in the range [resolves at HEAD](commits.md#check-before-committing).

For an authorized Markdown-only range, skip the first two conditions. Push as soon as the workflow permits it and every commit resolves. Keep all merge requirements.

In the same command as `git push <remote> <sha>:refs/heads/<branch>`, confirm the remote topic head and its runs, or for a first push confirm the branch is still absent and the target SHA unchanged. For a Markdown-only range, also confirm that `git diff --name-only <base> <sha>` and each commit in the range show only Markdown changes. If the base or branch state changes, reassess the range before pushing.

Report out-of-scope defects or optimizations to the user. When authorized, file follow-up issues with verified causes and measurements and reference them in the pull request.

## Merging

1. Verify that all required checks and reviews pass on the pull request head. Record its SHA and the [CI runs for that revision](../development/testing/running.md#ci).
2. Skip formatting for a Markdown-only pull request. Otherwise, with authorization to dispatch [format.yml](../../../.github/workflows/format.yml) and allow its push, run `gh workflow run format.yml --ref <branch>` and check that run for success.
3. Read the head SHA again. If it changed, inspect the diff and verify required checks and reviews on the new head. Never assume a formatting push triggered pull request CI or attribute earlier runs to it. Report missing checks as unverified and keep the merge pending until its requirements hold.
4. When authorized, squash-merge the verified head with `gh pr merge <number> --squash --match-head-commit <sha>` or a merge tool that checks the head SHA. Honor branch protection and report any block.
5. After merging, preserve unfinished work when returning to the target branch and updating it with `git pull --ff-only`. Delete branches only with user authorization.
