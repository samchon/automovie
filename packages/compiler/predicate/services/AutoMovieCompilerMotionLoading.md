# src/services/AutoMovieCompilerMotionLoading.ts#AutoMovieCompilerMotionLoading.load

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The bytes and the identity of the program decide the result. `internal/motion-archive/readStored.ts` reads six fields of a header and hands the rest to the decoder, which rebuilds any plain value by its type. No step reads the name of a body, a link or a statement.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The header is tested field by field, then every number that points somewhere is tested. This is the method of `mj_loadModelBuffer` and `mj_validateReferences` in MuJoCo at `da8449a12f4c`, `src/engine/engine_io.c`. The digest of the header is tested before the form and the identity, so another program is never taken for a damage. The digests are SHA-256.

There is no constant beside the sizes of the header, no tolerance and no limit. A list grows as it is read, so a number that claims more members than there are bytes reserves nothing for them.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieCompilerMotionLoading.test.ts` reads back what was stored. It turns one bit in every byte, cuts the bytes at every length, reads them out of a larger buffer, and changes 2,000 payloads whose digests fit again. `internal/motion-archive/storedMotion.test.ts` loads the compiled motions of a ball beside a barrier, an excavator, a horse and a person, compares each with the one before it was stored, and plays both at 1,000 seconds on both sides.

Bytes that end too early, that were changed or that hold numbers which point nowhere no longer say what the motion was. Bytes of another form or of another program may mean something else by the same places. So each of them is refused.

A cut cord and a repeating way are loaded from a motion that is written by hand. No compiled motion with a loose part is tested. The repair is a test with a load on a cable, as soon as the compile takes loose parts. No test has run in CI. The repair is that run.

- satisfied: false
