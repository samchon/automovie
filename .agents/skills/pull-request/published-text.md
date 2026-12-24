# Published text

Write pull requests, issues and comments under the [writing rules](../prompting/documentation.md). In PowerShell, set `$OutputEncoding` to UTF-8 without a byte order mark, such as `[System.Text.UTF8Encoding]::new($false)`, and pass text through a single-quoted here-string (`@' ... '@`) piped to `--body-file -`. Read back the published text.

Commits, issues, pull requests and comments never name:

- a path, tool or page of the user's gitignored working record. State only the result of the check it holds;
- a third-party digital-human product, in any spelling. Delete and recreate an issue or comment that does. This rule is the user's authorization for that deletion.

## Closing issues

Close a resolved issue as soon as its fix is committed and verified by passing tests or CI, without waiting for the pull request to merge. Cite the pull request, resolving commit SHA and passing check run in the closing comment. Reopen an issue if its fix is reverted or regresses.

Keep an issue open while its checks fail, its verification is incomplete, its acceptance requires unpassed visual still or bake inspection, or it is an umbrella tracker with open child issues.

When an issue's acceptance needs the merged result, end its resolving commit with `Close #n: <title>` instead, and confirm before merging that its fix remains.
