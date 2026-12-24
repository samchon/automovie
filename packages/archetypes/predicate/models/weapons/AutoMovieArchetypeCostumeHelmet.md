# src/models/weapons/AutoMovieArchetypeCostumeHelmet.ts#AutoMovieArchetypeCostumeHelmet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Open, closed and brimmed helmets are hollow domes with the openings of their kind. A sallet and a close-helmet raise a visor on a pin at each temple; its clearance is checked at both ends of the way and not between them (`declareHelmet.ts`). The compiler resolves the shell, its mass and its contacts. A fitted helmet shows its padding.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The author picks the kind and gives the plate, and the pad when a wearer is named. Openings, rim, crown, visor and the lining's density are inputs with authored defaults. The compiler reports a visor that meets the helmet down or raised.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

All three kinds are compiled in the costume test, which reports an open one without a thickness. Named cases hold two visored helmets to their records' width, height and depth, raise a visor to the end of its travel, report one set too close to its crown, and read an armet and a cabasset of an author's own rim and crown. These cases have not run in CI.

- satisfied: false
