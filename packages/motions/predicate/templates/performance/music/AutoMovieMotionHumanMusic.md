# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.conduct

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Stroke.beatFigure` over the entered body.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The meter, a point for each beat, the bars and the tempo are parameters. The template orders the points by meter: down and up, down, out and up, or down, inward, out and up.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `music-conduct-2-beats`, `music-conduct-3-beats` and `music-conduct-4-beats` ask for the beats of one bar in order, for a baton tip that moves between them and for the right hand's grip at each. The direction of a beat is not asked. The test beside the file asks that a second bar ends on the eighth beat.

# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.bowViolin

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Stroke.bowHair` of a bow already in the right hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The violin, the string, the direction, the travel of the hair, the sounding point, the tilt, the clearance and the lengths are parameters. An up-bow takes the same travel in the reverse order.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `violin-bow-down` and `violin-bow-up` ask for `contact` before `lift`, for a frog that moves between them and for the right hand's grip at both. That the hair stays on the string is not asked.

# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.playGuitar

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The fretting `Hand.pressSites` takes the chords on the string targets with the thumb behind the neck, `Reach.arm` strums by one course for each eighth or a second `Hand.pressSites` picks, `Contact.hold` states the lap of a sitter, and `Groove.over` moves the body, all on one `Groove.clock`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The chords, the tempo, the bars, the depth of the neck, the strum and the picking are parameters; `STRUM`, `PICKING` and `CHORD_SHAPES` are exported tables an author may replace. Fret and beat numbers are added up from the chord list. The compiler finds each string and fret on the instrument.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `ensemble-guitar-strum` and `ensemble-guitar-fingerpick` ask for the beats in order and for an index finger at the fifth fret when the second chord sounds. The test beside the file asks when the fingers of a chord land and leave, for the way of the strum and for a silent stroke above the strings. A guitar on a strap has no case.

# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.playDrumKit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` carries each stick through a raised place and a touch for every stroke, `Foot.plant` keeps both feet on the live pedals, `Mechanism.drive` moves the plates, and `Groove.over` moves the head and the shoulders.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The groove, the height of each stick, the travel of the pedals, the tempo and the bars are the author's; `GROOVES` is an exported table of bars. The template repeats the bar and counts its parts. Where a stick lands is the site of the kit.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `ensemble-drums-rock` asks for the crash on the first beat, the right stick on the hi-hat and the left one on the snare on their beats. The test beside the file asks for the instants of the kick and of both sticks. Clearance between the crossed forearms is not asked.

# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.playWindInstrument

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` holds the mouthpiece at the mouth, `Pose.add` fills and empties the chest for each phrase, `Hand.pressSites` presses a trumpet's valves or a second `Reach.arm` lays the other hand on the keys, and `Groove.over` moves the bell with the trunk.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The phrases, the fingering, the press, the tempo and the intensity are parameters. `INTENSITIES` is an exported table, and `facing` replaces the usual slant of the instrument. The beats of the phrases are added up.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `ensemble-wind-flute`, `ensemble-wind-saxophone` and `ensemble-wind-trumpet` ask for the phrases in order and for the mouthpiece on the mouth through both. The test beside the file asks for the breath before each phrase and for the valves in order. The rise of the bell is not asked.

# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.playCello

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `drawAcross` draws the bow once for each note, `Hand.pressSites` stops the string, `Pose.add` rocks the forearm for a vibrato, `Contact.hold` states the knees and the chest on the body, and `Groove.over` leans the trunk.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The notes, the stroke of the bow, the rock of the forearm and the tempo are parameters, and `POSITIONS` is an exported table of semitones. The start of a note is the sum of the beats before it. The elbow's height follows the plane of the bow in the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `ensemble-cello` asks for three notes in order, for the right hand on the frog through all of them and for a bow that travels. The test beside the file asks for the fret and the time of a stopped note, the turn of the bow and the number of rocks. That the hair stays on its string is not asked.

# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.singWithMicrophone

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` holds the microphone before the lips and carries the free palm, or two `Grip.on` hold a stand and tip it over its kept foot. `Pose.add` and `Trunk.lean` go with each passage through `besides`, one expression of keys goes from the face of a passage to that of the next, and `Speech.speak` says the words.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The passages, the style, the seconds between them and the tilt are parameters, and `SINGING` is an exported table of distances and degrees. The rest of a passage after its change is declared as a split.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `ensemble-sing-handheld` asks for a microphone some centimetres from the mouth and farther away at full voice. The test beside the file asks for both distances and for a stand that tips about the place of its foot, and for one row of faces from nothing to nothing. A stand has no case.

# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.djTurntableMix

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Mechanism.drive` moves each platter, fader and knob in one row of keys, `Grip.on` keeps the hands on them, `Reach.arm` cups the ear and raises the arm on the drop, and `Groove.over` bounces with the beat.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stages, their bars, the tempo and all travels are parameters, and `DJ_TRAVELS` is an exported table. The template counts beats and orders the keys of a joint. The way of a knob under the hand is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `ensemble-dj-mix` asks for the four stages in order, for a hand on the record while cueing, for one on the crossfader while scratching and for a palm above its shoulder on the drop. The test beside the file asks that every control is home before the next stage.
