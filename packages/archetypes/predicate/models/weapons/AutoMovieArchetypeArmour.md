# src/models/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Eight kinds of helmet, body and limb armour are each declared as one rigid hollow shell with a single wear socket at the origin. Nothing on them moves: the visor is fixed, the gauntlet's fingers are one box, and straps and lining are not drawn.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

An unfitted piece takes its envelope and mass from the chosen museum record. A fitted one adds the author's pad and plate to the wearer's measures by declared sums, while a mail wall's thickness and a helmet dome's radius are laws the compiler evaluates.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Fit tests hold a cuirass to its record's size and weight, a closed helmet outside the padded head, a cuirass from waist to shoulders and the limb pieces round their limbs. They also check that a missing pad, plate or forearm tape is reported by itself without hiding the other measures.

- satisfied: true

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
