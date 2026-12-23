# src/models/weapons/AutoMovieArchetypeStageBayonet.ts#AutoMovieArchetypeStageBayonet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A foam socket bayonet is declared as a blade, a crank and four walls round an open square socket. The locking slot that would hold it on a stud is not modelled, so nothing in `firearm-geometry/declareSocketBayonet.ts` keeps it on the barrel but the motion that carries it. A slot declared on the socket's wall replaces that.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The socket is bored for the barrel its author names, the family's musket when none is named, plus half a millimetre all round. The walls stand on the crank's rear end by connections, and blade, crank and mass are authored figures. No parameter reaches the blade, the crank, the socket's length, its wall or the mass in `stage-prop-geometry/STAGE_BAYONET_SIZES.ts`; each becomes an input with a default.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests slide it over two muskets of different barrels with half a millimetre to spare, and place the socket's mouth at the crank's rear and the handle at its middle. A named case puts the tip a blade length above the shoulder. These tests have not run since the source changed.

- satisfied: false
