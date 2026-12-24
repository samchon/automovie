# src/models/architecture/interior/AutoMovieArchetypeTurnstile.ts#AutoMovieArchetypeTurnstile.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Cabinets with a card reader border a passage that either three arms on a leaning hub or two glass leaves bar. The arms turn as one body, and each leaf turns on its own post. The author states every size, the plinth, lid, round ends and bearings with it. The gate never locks: what holds the barrier until a card is read belongs to the scene.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The arms are one direction of 45 degrees turned by thirds about the hub, which the compiler places. Relations keep the reader on the lid, the bearings on the cabinet's face, the hub's root inside the cabinet, and the arms and leaves out of it. Sums of widths fit the arm and the two leaves across the passage.

Two terms in `src/internal/turnstile/declareTripodBarrier.ts` still state by hand the moment an arm points straight down, once against the floor and once against the cabinet. The compiler reads a relation at the ends of a turn, and this moment lies between them. The `@todo` there names the relation through the whole turn that replaces both.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The turnstile cases find one arm level across the passage with the others hanging, touching neither cabinet nor floor through the turn, and the open leaves standing beside the cabinets with the corridor free. An author's own tripod and flap gate keep their stated plinth, lid and held arm, and twelve impossible gates are refused by the part or rule that fails. The own gates and the named refusals have not run. Repair: run `src/executable/cases/turnstileCases.ts` in CI.

- satisfied: false
