# Commits

Use the main checkout on the user's or brief's specified branch or the pull request branch. Never create git worktrees, per-agent branches or checkout copies.

When authorized to commit, include only owned paths. Never commit `.wiki/`.

Inspect both staged and unstaged changes for each path. Review the entire working-tree file for `git commit --only`. If a path includes another owner's edits or unrelated changes, leave the file and its index entry untouched. Defer that path until its changes can be committed separately. Continue with independent paths.

- Before committing, register new files with `git add --intent-to-add -- <path>`. Add `--force` under ignored folders.
- Use one plain `git commit --only -m "<subject>" -- <paths>` command. Write only the subject line under the [publication limits](published-text.md).
- Omit trailers and agent attribution. Name only methods the committed code follows.

Never amend commits, stage other changes, wrap git in script blocks or write refs with plumbing such as `commit-tree` or `update-ref`. Report incorrect commit messages without rewriting them. Include them as open items in an authorized pull request update.

Read git state without locks, as in `git --no-optional-locks status`.

Never stop git commands that may write the index. Retry blocked commits when `index.lock` clears. Never delete it.

## Check before committing

Verify the commit resolves at HEAD. Check that every imported file is committed and no committed file imports a deleted module. Report dependencies on another owner's uncommitted changes to the coordinator and mark the commit unverified until those changes are committed.
