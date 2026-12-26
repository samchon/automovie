# Pull requests

A request to open a pull request includes committing and pushing its changes. Leave version bumps, tags and releases to the maintainer.

## Opening

Create a `<type>/<scope>` branch in the main checkout from the target branch, `master` unless the user names another, and open the pull request against it. Title it `<type>(<scope>): <imperative lowercase subject>`, which becomes the squash subject.

State in the opening body the intent, scope, deferred work, local verification, reproduction steps and skipped checks, workflows and steps.

## Updating

Record later fixes and each [self-review](../review/SKILL.md) round in a `COMMENT` review, with findings attached to the lines they concern.

While the current head's workflows run, prepare and commit the next batch locally. Push a range only when:

- every workflow run on the remote head except `website.yml` has finished and its full log is available, unless the user directs immediate pushes of verified batches during earlier CI runs;
- the latest completed pass of the test ttsc watch shows no error in code the range covers;
- every commit in the range [resolves at HEAD](commits.md#check-before-committing).

Push a range that changes only Markdown files at once, without the first two conditions.

Check the remote head's SHA and its runs in the same command as `git push <remote> <sha>:refs/heads/<branch>`. For a Markdown-only range, check in that command that `git diff --name-only <remote head> <sha>` lists only Markdown files.

Report a defect or optimization outside the pull request's scope in a follow-up issue with its verified cause and measurements, and reference that issue in the pull request.

## Merging

1. Verify the required checks on the pull request's head.
2. Unless the pull request changes only Markdown files, dispatch [format.yml](../../../.github/workflows/format.yml) on its branch with `gh workflow run format.yml --ref <branch>` and wait for it to succeed. The formatting commit it may push starts no pull request CI, so the checks of step 1 stand for the merge.
3. Squash-merge the pull request with `gh pr merge <number> --squash` or the pull request merge tool. Honor branch protection and report any block.
4. Check out the target branch and run `git pull --ff-only`.
