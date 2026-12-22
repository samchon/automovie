# src/models/music/AutoMovieArchetypeMicrophone.ts#AutoMovieArchetypeMicrophone.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Four kinds share the family: a handheld microphone, a boom stand, a lavalier and a desk stand. Each declares its own parts and sites; the stand adds a sliding tube and the desk stand a mute button.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The stand's travel is its highest less its lowest clip height, and its constraint keeps the overlap at full extension. The desk stand's base states a relative density of 4 against its other parts, authored so that the base outweighs them.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeMicrophone.test.ts` draws both measured kinds over 200 seeds, stands the tripod on three feet and raises clip and boom together through the whole travel. The microphone cases press the mute button and refuse one kind's dimension on another.
