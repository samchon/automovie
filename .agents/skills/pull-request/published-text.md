# Published text

Follow the [writing rules](../prompting/documentation.md) for pull requests, issues and comments. In PowerShell, set `$OutputEncoding` to UTF-8 without a byte order mark, such as `[System.Text.UTF8Encoding]::new($false)`. Pipe a single-quoted here-string (`@' ... '@`) to `--body-file -`. Read back the published text.

Keep these out of commits, issues, pull requests and comments.

- Paths, tools or pages from the user's gitignored working record. State only the check result.
- Third-party digital-human products in any spelling. Delete and recreate offending issues or comments. The user authorizes that deletion here.

## Closing issues

Close resolved issues as soon as the fix is committed and verified by passing tests or CI, without waiting for merge. Cite the pull request, resolving commit SHA and passing check run in the closing comment. Reopen on reversion or regression.

Keep issues open while checks fail, verification is incomplete or a required visual inspection has yet to pass. Keep umbrella trackers open while any child issue remains open.

When an issue's acceptance needs the merged result, end its resolving commit with `Close #n: <title>` instead, and confirm before merging that its fix remains.
