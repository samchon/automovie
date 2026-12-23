# src/models/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Eight kinds of helmet, body and limb armour are declared as hollow plates on one wear socket. Two helmets raise a visor, a cuirass and the limb pieces open on a hinge, and a gauntlet bends its mitten and thumb. No strap closes them, no finger joint follows the wearer's bone, and a mail shirt is stiff (`declareTorsoArmour.ts`, `declareLimbGuard.ts`, `declareGauntlet.ts`); the places name the functions they wait for.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

An unfitted piece takes its envelope and mass from the chosen museum record. A fitted one adds the author's pad and plate to the wearer's measures by declared sums, and every opening, share and travel is an input with an authored default. A mail wall is the solid sheet of the shirt's mass, which is not the solid worn (`createWornArmour.ts`, `thickness` of mail); it needs the weave's own mass.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Fit tests hold a cuirass to its record's size and weight, a closed helmet outside the padded head, a cuirass from waist to shoulders and the limb pieces round their limbs, and report a missing pad, plate or forearm tape by itself. Named cases read the hinges at the end of their travel and pieces of an author's own openings. These cases have not run in CI.

- satisfied: false

# src/models/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.bone

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This names the body segment a kind of armour covers. It returns only the segment's name; the wearer's skeleton and the attachment to it are resolved elsewhere.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The answer is a lookup by kind and side, and the types let no limb piece be named without its side. No measure enters it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A table test compares the segment for every armour kind, with limb pieces read on either side.

- satisfied: true
