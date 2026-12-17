# Reuse

Replay the same edits through fresh construction and the prepared reader. Compare requested values, source correspondence and ordered findings. Check that a refused request leaves independent outputs available.

## Change one dependency

- Change a dimension, skip a dependent result, edit again and request it. Switch layouts and undo the edit.
- Change only appearance. Count geometry builds to detect unnecessary work when shape is independent.
- Rebuild an intermediate value that stays equal for one consumer and changes for another. Count both branches through the next join. Repeat with a change that affects both.

## Isolate readers

- Interleave two instances with identical names. Mutate a returned buffer and reread both.
- Send the same measurements through the consumer's serialization path. Check reuse, then edit a nested measurement in place and verify that the earlier view stays intact.
- Reject an edit, retry it and revisit an older view. Finish an earlier read after a newer success and verify that the newer result survives.
