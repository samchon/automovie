# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Seven saved kinds of bed lead to six producers, the single and the double sharing one. Every producer hands the compiler the same bed family with its own kind chosen.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The body is a switch on the kind. The kind narrows the recipe's type and nothing is converted.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The bed test builds every kind twice from one seed, here and in the kind's own family, and finds them equal. It also doubles each banded maximum and sees it refused by name.

- satisfied: true

# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.single

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The single bed's entry is the platform bed's own function. The key does not fix the kind; the author still writes `single` among the parameters.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Reading this entry returns a function and calls nothing. Its declaration appears only when the author calls it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The bed test calls the platform bed for a single and compares it with the saved recipe. It does not look the function up in this table.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.double

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A double comes from the function that also makes the single. What parts them is the kind in the parameters and the trade size drawn for it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

There is no wrapper around the platform bed here, so the entry cannot widen or weigh anything.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The double is one of the seven kinds that the bed test builds from its own family and from the recipe with equal results.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.mattress

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This entry leads to the mattress without a base, a model that needs no kind among its parameters.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

It names the mattress family's `create` and nothing more.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Equality of the loose mattress and the recipe's mattress kind is checked in the bed test for the seeds it tries.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.hospital

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Care beds with raised rails are declared by the function found here. An author who wants a moving backrest will not find one behind it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Rails, litter and casters are all laid out in the hospital bed's family. The table holds a reference to it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The hospital case measures the rails of the very family this entry names, and the bed test equates that family with the saved kind.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.gurney

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The stretcher's function stands under this key. It declares the litter on fixed casters and no siderails.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Nothing is prepared for the stretcher before its function runs, neither a size nor a seed.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The stretcher case reads the declared heights from the gurney family itself. Its agreement with the recipe is part of the bed test.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.crib

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

An infant's crib with fixed slatted sides is what this function declares, under the crib family's own parameter type.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Counting slats is the compiler's work behind the crib's declaration, and the entry takes no part in it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The crib that the bed cases measure for gaps comes from the family named here. The bed test finds the saved kind equal to it.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.bunk

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two berths on four posts are declared by the function at this key. The ladder that a real bunk has is missing there too.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The guard's height and the climbing gap are written in the bunk bed's family. This is a pointer to it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The bed test runs the bunk both ways for the same seed. The guard and the gap are measured in the bed cases.

- satisfied: false
