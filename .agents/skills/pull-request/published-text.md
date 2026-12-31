# Published text

Follow the [writing rules](../prompting/documentation.md) for pull requests, issues and comments.

For an authorized post through the CLI in PowerShell, set `$OutputEncoding` to UTF-8 without a byte order mark with `[System.Text.UTF8Encoding]::new($false)`. Pipe a single-quoted here-string (`@' ... '@`) to `--body-file -`. Read back published text after every post or edit.

Keep these out of commits, issues, pull requests and comments.

- Paths, tools or pages from the user's gitignored working record. State only the check result.
- Names of AI models or tools, and agent trailers.
- Third-party digital-human products in any spelling. Delete and recreate offending issues or comments; the user authorizes that deletion here.

Report other offending published text privately; delete and recreate an issue or comment only when authorized.

## Closing issues

When authorized, close a resolved issue without a comment as soon as its implementation is committed. On reversion or regression, report the change and reopen the issue if authorized.

Keep umbrella trackers open while any child issue remains open.
