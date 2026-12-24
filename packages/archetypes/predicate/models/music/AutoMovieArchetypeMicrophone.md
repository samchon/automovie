# src/models/music/AutoMovieArchetypeMicrophone.ts#AutoMovieArchetypeMicrophone.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Four kinds share the family: a handheld microphone, a boom stand, a lavalier and a desk stand. Each declares its own parts, joints and sites. The stand's upper tube slides and its boom tilts, the lavalier's back jaw opens on its spring, and the desk stand has a mute button. The lavalier's cable is one straight rigid bar below the capsule: it does not bend with the wearer. `declareLavalierMicrophone.ts` marks it `@todo`, since a declaration has no hanging cord with a free end.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The stand's travel is its highest less its lowest clip height, and its rows keep the tube off the floor, its overlap at full extension and its hub below the sleeve. The back jaw's travel ends where its lever meets the front jaw, which the compiler finds. The desk stand's base has its own mass in kilograms, and two rows keep the mute button on the flat top and clear of the gooseneck. The published sizes of one handheld microphone and one boom stand are bands; `size: "specimen"` takes the author's instead.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeMicrophone.test.ts` draws both measured kinds over 200 seeds, stands the tripod on three feet with one under the boom, and raises clip and boom together through the whole travel. It keeps the mass centre of the stand and a mounted microphone over the feet with the boom level, up and down, tilts the boom about the clamp, opens the lavalier's jaws until the lever stops, and weighs the desk stand's base. It takes authored sizes and reports a missing one, a button off the flat top or into the gooseneck, and a button that sinks through the top. The microphone cases press the mute button and report one kind's dimension on another. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
