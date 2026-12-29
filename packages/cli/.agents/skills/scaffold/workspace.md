# Complete a workspace

Use the member folder the user selects. Reject folders excluded by workspace patterns.

Add the folder's literal path only if no pattern covers it. Reject uncovered paths containing glob metacharacters.

Add only missing catalog entries using the [dependency rules](dependencies.md). Preserve other settings even when a YAML anchor shares a mapping.

Extend the default catalog in place. pnpm rejects a file with both a top-level `catalog` and `catalogs.default`.
