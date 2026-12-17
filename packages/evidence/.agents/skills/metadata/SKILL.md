---
name: metadata
description: Proves that a scoped rewrite of evidence metadata changed no authored byte outside the metadata it owns.
---

# Metadata rewrites

A metadata rewrite may change only the evidence declarations it owns. Prove that by comparing bytes, never by reading a diff.

[verifyEvidenceMetadataRewrite](../../../src/internal/metadata/verifyEvidenceMetadataRewrite.ts) performs the comparison between an ancestor and a candidate directory. It is internal: no public export or command runs it. Without a `files` list it compares every Markdown file in either directory.

## Declare ownership

Give each operation exactly one ownership family, the narrowest that covers its change. A family that owns declarations leaves their delimiters and the other family protected, so a review rewrite cannot alter an acknowledgement, and a fingerprint rewrite owns the header token but never an identical token in a target or a reason.

Everything outside the owned family stays protected, including the BOM choice and line endings, because a reviewer reads the rendered body and cannot see a change there. Two limits follow:

- Adding or removing a declaration line inside an existing comment needs `comments`.
- Inserting or deleting a whole line for a comment fails under every family. Make it an ordinary authored change.

## Recognize declarations

Only a declaration that matches the checker's grammar is metadata. Protect everything else, including fenced or indented examples and a comment that mixes declarations with other text. A rewrite that breaks the grammar, such as a fingerprint that is not `#` and seven lowercase hexadecimal digits, therefore fails as a protected change.

Compare the patterns with the installed checker when `@wrtnlabs/evidence` is upgraded.

## Compare protected projections

Project the ancestor and the candidate by removing only the owned metadata, recording where each projected byte came from. Equal projections prove the rewrite. On a difference, map the first differing projected byte back to line, column and byte offset on both sides, and direct a body revision to an ordinary authored change from the clean ancestor.

Admit only regular files present on both sides. A rewrite cannot add or remove a file, and it never follows a symbolic link or a non-file path.

## Decode strictly

Decode UTF-8 strictly and report the first invalid byte; no lossy decoder is permitted. Flag a replacement character on either side. Count each mojibake signal, such as `??`, `Ã`, `Â` or `â€`, in the candidate against the ancestor and flag only an increase, since the ancestor may already contain the token legitimately.

## Audit bulk rewrites

A rewrite that changes metadata in more than one file, or is declared bulk, needs a rendered sample: a line from a changed file, its language, the identity of the person or agent who confirmed it reads correctly, and text that matches a structural declaration in the candidate exactly. For a heading declaration, give the heading's line and the whole section with its reason.

## Report every finding

Reject an invalid directory, ownership or file path at once. Otherwise collect diagnostics across all files before failing, then throw once with the full list. Each file reports only its first protected difference, and a file with invalid UTF-8 is not compared, so verify again after repairing it.

On success, report the ownership, whether the run was bulk, each file's metadata change and the SHA-256 of its protected projection.

## Verify

Test each ownership with fixtures that change one owned byte, one protected byte and one encoding hazard, and assert the located diagnostics exactly.
