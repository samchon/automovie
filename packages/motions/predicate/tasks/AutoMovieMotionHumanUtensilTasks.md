# src/tasks/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.scoop

## @evidence contracts/development/common.md#meaningful-documentation

The spoon is held at entry. Its poses use the authored course frame, and the durations are in seconds. An optional food portion begins riding the spoon at `scooped`.

## @evidence contracts/development/implementation.md#principled-implementation

The named loading and lift phases key a single custody move. An authored portion mounts at the transition between them. The entered support and spoon grip continue through both phases.

## @evidence contracts/development/implementation.md#efficient-algorithms

The shared custody command prepares the arm fit and course once for those keys. Playback samples its prepared tracks.

# src/tasks/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.IScoop

## @evidence contracts/development/common.md#meaningful-documentation

The subject identifies a held spoon. The rigid poses describe that same spoon in an independent frame and the two durations use seconds.

## @evidence contracts/development/design.md#principled-representation

The three required transforms establish the entry, loading and lift keys. Positive lengths and custody are admitted by the phase and custody owners.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The contract reuses rigid poses and a frame target for the course. The optional portion adds only the food subject and the contact that carries it.

# src/tasks/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.turnFastener

## @evidence contracts/development/common.md#meaningful-documentation

Enter with the wrench held. The authored times name approach, turn and withdrawal. The wrench and fastener supply the frames that mate.

## @evidence contracts/development/implementation.md#principled-implementation

The template delegates to the held-tool drive and the entered body. The wrench stays seated while the receiver advances.

## @evidence contracts/development/implementation.md#efficient-algorithms

One phase clock supplies both bodies' working instant. The held-tool drive prepares its joint curve and fitted reach together.

# src/tasks/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.crankJack

## @evidence contracts/development/common.md#meaningful-documentation

The author supplies a free hand, the jack's handle, and the length and direction of the stroke.

## @evidence contracts/development/implementation.md#principled-implementation

The grip drive follows the articulated handle and publishes its travel. The jack's model owns the lift it couples to that travel.

## @evidence contracts/development/implementation.md#efficient-algorithms

The template binds the single crank drive to the phase clock. Playback evaluates the existing articulation and the prepared hand reach.

# src/tasks/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.reseatWheel

## @evidence contracts/development/common.md#meaningful-documentation

The wheel enters in its lead grip. Give the other grip, the mating sockets and the permitted extraction length along the hub axis.

## @evidence contracts/development/implementation.md#principled-implementation

A single custody placement guides the wheel off and back onto the hub. The other hand follows the wheel's grip until the hub receives it.

## @evidence contracts/development/implementation.md#efficient-algorithms

The placing arm is fitted before the supporting hand. Both follow the same object and share a transfer cue.

# src/tasks/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.serviceWheel

## @evidence contracts/development/common.md#meaningful-documentation

The chain enters beside an assembled hub, wheel and fastener, with the jack and wrench already placed. The caller provides the hand, kneeling positions, any separate jack arrival, tool placement and phase lengths.

## @evidence contracts/development/implementation.md#principled-implementation

The chain appends the existing actions in service order. The hub retakes the same wheel before the jack is lowered and the wrench tightens the fastener.

## @evidence contracts/development/implementation.md#efficient-algorithms

The chain records the public templates and leaves all body and prop preparation to those templates.
