# src/font/AutoMovieIngestFont.ts#AutoMovieIngestFont.decode

## @evidence .agents/skills/contracts/clauses.md#format-decides

The sfnt tables of the file decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Class kerning is expanded over every code point of both glyphs with no budget (`src/internal/truetype/decodeTrueTypeFont.ts:169-171`), so a small file can make an unbounded list. Repair: bound the pairs, and report the ones left out.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

ISO/IEC 14496-22 (OpenType) tables are cited; glyph point limits are named constants with their reason.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls the public function; the tests call the internal decoder. Repair: add public tests on unrelated fonts.

- satisfied: false

# src/font/AutoMovieIngestFont.ts#AutoMovieIngestFont.chooseName

## @evidence .agents/skills/contracts/clauses.md#format-decides

The requested language tags and the records of the name table decide the choice.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

It returns the text, or null when the font states no such name.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Language tag lookup of RFC 4647.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls it. Repair: add public tests over unrelated name tables.

- satisfied: false

# src/font/AutoMovieIngestFont.ts#AutoMovieIngestFont.names

## @evidence .agents/skills/contracts/clauses.md#format-decides

The name table of the file decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

A damaged or unreadable record is left out and named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

ISO/IEC 14496-22 (OpenType) tables are cited for the name table.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls the public function. Repair: add public tests on unrelated fonts.

- satisfied: false
