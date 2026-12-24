# Commits

Work in the one main checkout, on the branch the user or brief names or on the pull request's branch. Never create a git worktree, a per-agent branch or another copy of the checkout.

Commit only the paths you own with one plain command: `git commit --only -m "<subject>" -m "<body>" -- <paths>`. Register a new file first with `git add --intent-to-add -- <path>`, adding `--force` under an ignored folder. Name a method in the message only if the committed code follows it.

Never amend a commit, stage other changes, wrap git in a script block or write a ref with plumbing such as `commit-tree` or `update-ref`. Record a wrong commit message as an open item in the pull request body instead of rewriting it.

Read git state without taking locks, as in `git --no-optional-locks status`. Never stop a git command that may write the index. If `index.lock` blocks a commit, retry after it clears instead of deleting it.

## Check before committing

Check that the commit resolves at HEAD: every file it imports is committed, and no committed file imports a module it deletes. When it needs another owner's uncommitted change, name that change in the commit body and mark the commit unverified until that change is committed.
