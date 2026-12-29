# Commits

Use the main checkout on the user's or brief's specified branch or the pull request branch. Never create git worktrees, per-agent branches or checkout copies.

Commit only owned paths. Never commit `.wiki/`.

- Before committing, register new files with `git add --intent-to-add -- <path>`. Add `--force` under ignored folders.
- Use one plain `git commit --only -m "<subject>" -- <paths>` command. Only for a tolerance change, add `-m "<change and justification>"` before `--`.
- Omit trailers and agent attribution. Name only methods the committed code follows.

Never amend commits, stage other changes, wrap git in script blocks or write refs with plumbing such as `commit-tree` or `update-ref`. Record incorrect commit messages as open items in the pull request body without rewriting them.

Read git state without locks, as in `git --no-optional-locks status`.

Never stop git commands that may write the index. Retry blocked commits when `index.lock` clears. Never delete it.

## Check before committing

Verify the commit resolves at HEAD. Every file it imports must be committed and no committed file may import a module it deletes. Report dependencies on another owner's uncommitted changes to the coordinator and mark the commit unverified until those changes are committed.
