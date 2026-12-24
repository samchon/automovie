# src/templates/everyday/tasks/AutoMovieMotionHumanOutdoor.ts#AutoMovieMotionHumanOutdoor.gardenDigAndPlant

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A dig stands on `Base.support`, in which the driving foot bears on the tread of the shovel between two stays on the ground. The shovel goes through the author's poses in both hands by `Custody.share`, over a `Trunk.crouch` and a `Trunk.turn` for each scoop. A planting stays on the entered knees with a `Trunk.bow`. One `Grip.on` works the trowel, `Custody.share` lowers the plant, and each palm draws and presses the soil in one traced `Reach.arm`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The poses of the shovel, the tread, the share of the weight on it, the places of the trowel and of the plant, the bends and every length of time are the author's. The palms take their sides of the stem from a sign for the left and the right hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `outdoor-shovel-dig` asks, for each of two scoops, for the right sole on the shovel while the blade goes down at least 18 cm and off it afterwards, for a left sole that bears throughout, for a grip that is drawn back at least 20 cm, for a blade raised at least 45 cm and carried at least 60 cm to the left, for a back of the blade that looks within 47 degrees of straight down under the load and at least 60 degrees off it once it is tipped, and for a left knee bent at least 35 degrees. `outdoor-plant-seedling` asks for the way of the trowel down and up, for both hands on the plant while it goes down at least 18 cm, and for palms that close in at least 8 cm and then press down at least 12 mm.

Broken: the soil stays where it is. Repair: matter that is parted and heaped at the instants of an action, which the engine lacks, as the tag at the function says. Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanOutdoor.ts#AutoMovieMotionHumanOutdoor.fishingCastAndReel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The arm brings the grip of the held rod to its places by `Reach.arm`. In a cast `Hand.sequence` hooks the index and lets it go, `Look.at` follows the water and `Trunk.turn` turns with the rod. The other two drive the crank by `Mechanism.drive` with a `Grip.on` that follows its knob, and a fight adds `Trunk.crouch` and `Trunk.lean`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two `SWINGS` and the bends of `LINE_FINGER` are exported and stated as authored, and an author's own replace them. Other casts, the turns of the crank in each leg, the number of pumps and the paces are the author's. The travel of the crank at the end of each leg is the sum of the degrees of the legs so far. Broken: the lean of a fight follows from the pull of the fish, and the author has to state it, because a pull on a held thing does not reach its holder. Repair: state the pull when the engine takes one, as the tag at `IFightFish.brace` says.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `outdoor-cast-overhead` and `outdoor-cast-sidearm` ask for a tip at least 80 cm behind the grip when loaded and at least 80 cm ahead of it when the line goes, over the hand for one and beside it for the other, at least 20 cm from the temple, and for an index bent as stated when loaded and straight at the release. The second one bends a finger of its own. `outdoor-reel` asks for the left hand on the knob through every leg, for half a circle of the knob in the first leg and for a tip that rises and falls at least 30 cm in the twitch. `outdoor-fight-fish` asks for three pumps with a chest at least 5 cm behind where it stood at first and with bent knees. The line, the bail and the bend of the rod are not shown, and the words above the namespace say so for the line.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
