---
name: pull-request
description: Commits work, publishes issues and comments, and opens, updates and merges AutoMovie pull requests when authorized.
---

# Pull request

Use this workflow when the user authorizes the action, directly or through a brief. A request to open a pull request includes committing and pushing its changes. Leave version bumps, tags and releases to the maintainer.

## Commits

Work in the one main checkout on the branch the user or brief names, or on the branch you [open a pull request](#opening-a-pull-request) from. Never create a git worktree, a per-agent branch or another copy of the checkout.

Commit only the paths you own with one plain command: `git commit --only -m "<subject>" -m "<body>" -- <paths>`. Write the subject as an imperative sentence. Name a method in the message only if the committed code follows it. Register a new file first with `git add --intent-to-add -- <path>`, adding `--force` under an ignored folder. Never amend a commit, stage other changes, wrap git in a script block or write a ref with plumbing such as `commit-tree` or `update-ref`. If `index.lock` blocks a commit, retry after it clears instead of deleting it. Record a wrong commit message as an open item in the pull request body instead of rewriting it.

Read git state without taking locks, as in `git --no-optional-locks status`. Never stop a git command that may write the index; let it finish.

Before each commit, check that it resolves at HEAD:

- run `git status --short` on every path the committed files import, so none is untracked;
- before deleting a module, run `git grep -l <name> HEAD`, so no committed file imports it;
- name another owner's uncommitted dependency in the commit body and mark the commit unverified until that owner's commit lands.

## Published text

Write pull requests, issues and comments under the [writing rules](../prompting/documentation.md). In PowerShell, set `$OutputEncoding` to UTF-8 without a byte order mark, such as `[System.Text.UTF8Encoding]::new($false)`, and pass text through a single-quoted here-string (`@' ... '@`) piped to `--body-file -`, so backticks are not parsed as escape characters. Read back the published text.

Never name a path, tool or page of the user's gitignored working record in a commit, issue, pull request or comment. State only the result of the check it holds.

Never name a third-party digital-human product in a commit, issue, pull request or comment, in any spelling. Delete and recreate an issue or comment that does. This rule is the user's authorization for that deletion.

## Opening a pull request

Create a `<type>/<scope>` branch in the main checkout from the target branch, `master` unless the user names another, and [commit](#commits) only paths you own. Push the branch and open the pull request against the target branch. Title it `<type>(<scope>): <imperative lowercase subject>`, which becomes the squash subject.

### Body

State the intent, scope, deferred work, local verification, reproduction steps and skipped checks, workflows and steps in the opening body.

## Updating a pull request

Record later fixes and each [self-review](../review/SKILL.md) round in a `COMMENT` review, with findings attached to the lines they concern.

While the current head's workflows run, prepare and commit the next batch locally. Push a range only when:

- every workflow run on the remote head except `website.yml` has finished and its full log is available;
- the latest completed pass of the test ttsc watch shows no error in code the range covers;
- every commit in the range [resolves at HEAD](#commits).

Push a range that changes only Markdown files at once, without the first two conditions.

Check the remote head's SHA and its runs in the same command as `git push <remote> <sha>:refs/heads/<branch>`, so no newer head can arrive between the check and the push. For a Markdown-only range, check in that command that `git diff --name-only <remote head> <sha>` lists only Markdown files.

Report a defect or optimization outside the pull request's [review scope](../review/SKILL.md#review-rules) in a follow-up issue with its verified cause and measurements, and reference that issue in the pull request.

### Closing issues

Close a resolved issue as soon as its fix is committed and verified by passing tests or CI, without waiting for the pull request to merge. Cite the pull request, resolving commit SHA and passing check run in the closing comment. Keep an issue open while its checks fail, its verification is incomplete, its acceptance requires unpassed visual still or bake inspection, or it is an umbrella tracker with open child issues. Reopen an issue if its fix is reverted or regresses.

When an issue's acceptance needs the merged result, end its resolving commit with `Close #n: <title>` instead. Remove the line when reverting, and confirm in `git log <remote>/<target branch>..HEAD` before merging that its fix remains.

## Merging

1. Verify the required checks on the pull request's head.
2. Dispatch [format.yml](../../../.github/workflows/format.yml) on the pull request branch with `gh workflow run format.yml --ref <branch>` and wait for it to succeed. Skip this step for a pull request that changes only Markdown files. The formatting commit it may push starts no pull request CI, so the checks of step 1 stand for the merge.
3. Squash-merge the pull request with `gh pr merge <number> --squash` or the pull request merge tool so the target branch's push workflows, including website deployment from `master`, run normally. Honor branch protection and report any block.
4. Check out the target branch and run `git pull --ff-only`.
