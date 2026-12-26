# src/services/AutoMovieCompilerMotionLayout.ts#AutoMovieCompilerMotionLayout.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The digest covers a constant tag, the form of the stored bytes and the caller's program `identity` (`src/internal/motion-archive/describeProgram.ts`). The form is taken from a sample with one value of each encoded kind and the header fields (`createLayoutSample.ts`), which names no action, body or object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

It reads no session and no file, keeps nothing and changes nothing. It delegates the encoding and digest to the plain-content service of `@automovie/geometry`, and its cost does not grow with any input. The header layout it covers states its MuJoCo source (`src/internal/motion-archive/HEADER.ts`). The answer is a comparison value; the loader compares the layout and identity digests of the bytes themselves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

The function cannot fail and gives no empty result. `src/services/AutoMovieCompilerMotionLayout.test.ts` calls the public service and varies the identity, and the loading tests refuse another form (`src/services/AutoMovieCompilerMotionLoading.test.ts:83`). Both passed on CI at `d7d2963f66`, with compiler source unchanged since. `src/services/AutoMovieCompilerMotionStoring.test.ts` compares the form digest in a stored header with that of hand-written bytes; this case has no CI result yet. No declaration or edit enters this function, so fresh-session equivalence does not apply.

- satisfied: true
