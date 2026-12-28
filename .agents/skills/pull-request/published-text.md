# Published text

Follow the [writing rules](../prompting/documentation.md) for pull requests, issues and comments. In PowerShell, set `$OutputEncoding` to UTF-8 without a byte order mark, such as `[System.Text.UTF8Encoding]::new($false)`. Pipe a single-quoted here-string (`@' ... '@`) to `--body-file -`. Read back the published text.

Keep these out of commits, issues, pull requests and comments.

- Paths, tools or pages from the user's gitignored working record. State only the check result.
- Names of AI models or tools, and agent trailers.
- Third-party digital-human products in any spelling. Delete and recreate offending issues or comments. The user authorizes that deletion here.

## Closing issues

Close a resolved issue without a comment at its first committed implementation, without waiting for merge. Reopen on reversion or regression.

Keep umbrella trackers open while any child issue remains open.
