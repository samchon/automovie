# Pull requests

A request to open a pull request includes committing and pushing its changes. Leave version bumps, tags and releases to the maintainer.

## Opening

In the main checkout, branch `<type>/<scope>` from the target, `master` unless the user specifies otherwise. Open against that target. The title `<type>(<scope>): <imperative lowercase subject>` becomes the squash subject.

In the opening body, state the intent, scope, deferred work, local verification and reproduction steps. List skipped checks, workflows and steps.

## Updating

Record later fixes and each [self-review](../review/SKILL.md) round in a `COMMENT` review, with findings attached to the lines they concern.

Prepare and commit the next batch locally while workflows run. Push only when all three conditions hold, except for Markdown-only ranges.

- All remote head workflows except `website.yml` have finished with full logs available, unless the user orders immediate pushes of verified batches during earlier CI runs.
- The latest completed test `tsc --watch` pass shows no errors in the range's code, and unimported package modules in the range have been checked.
- Every commit in the range [resolves at HEAD](commits.md#check-before-committing).

Push Markdown-only ranges immediately once every commit resolves, skipping the first two conditions.

Check the remote head's SHA and its runs in the same command as `git push <remote> <sha>:refs/heads/<branch>`. For a Markdown-only range, check in that command that `git diff --name-only <remote head> <sha>` lists only Markdown files.

File out-of-scope defects or optimizations as follow-up issues with verified cause and measurements. Reference them in the pull request.

## Merging

1. Verify the required checks on the pull request's head.
2. Unless the pull request changes only Markdown files, dispatch [format.yml](../../../.github/workflows/format.yml) on its branch with `gh workflow run format.yml --ref <branch>` and wait for it to succeed. The formatting commit it may push starts no pull request CI, so the checks of step 1 stand for the merge.
3. Squash-merge the pull request with `gh pr merge <number> --squash` or the pull request merge tool. Honor branch protection and report any block.
4. Check out the target branch and run `git pull --ff-only`.
