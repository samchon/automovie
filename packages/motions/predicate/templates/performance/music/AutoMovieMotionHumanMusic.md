# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.conduct

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Stroke.beatFigure` over the entered body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The bar, the bars, the tempo, the frame and the size of the figure are parameters. A bar is either a named meter with a point for each named beat or a list of points in their order, for any meter. The template puts the named beats in the order of the meter: down and up, down, out and up, or down, inward, out and up. A point is a share of the half size of the figure.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `music-conduct-2-beats`, `-3-beats`, `-4-beats` and `-7-beats` ask for the beats of one bar in order, for the tip of the baton at the place of each beat when it comes, and for the right hand's grip at each. The places are written in the order of the meter, so a bar beaten in another order fails. The seven beats are an author's own list. The tests beside the file ask that a second bar ends on the eighth beat and that an own bar of five is traced twice.

- satisfied: true

# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.bowViolin

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Stroke.bowHair` of a bow already in the hand that is asked for.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The violin, the string by its site, the hand, the direction, the travel of the hair, the sounding point, the tilt, the clearance and the lengths are parameters. An up-bow takes the same travel in the reverse order.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `violin-bow-down` and `violin-bow-up` ask for `contact` before `lift`, for a frog that goes at least 0.35 m between them and stays lower than the tip by the tilt, and for the right hand's grip at both. `violin-bow-frog-down` and `violin-bow-frog-up` start and end the stroke at the frog over the middle of the string, and ask for the end of the hair on the string's own site there. The tests beside the file ask for the order of the travel, for a bow in the left hand and for a string of any name.

- satisfied: true

# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.playGuitar

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The fretting `Hand.pressSites` takes the chords on the string targets with the thumb behind the neck, `Reach.arm` strums by one course for each eighth or a second `Hand.pressSites` picks, `Contact.hold` states the lap of a sitter, and `Groove.over` moves the body, all on one `Groove.clock`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The chords, the tempo, the bars, the depth of the neck, the strum, the picking and the moves of the body are parameters. `STRUM`, `PICKING`, `CHORD_SHAPES` and `MOVES` are exported tables an author may replace. Fret and beat numbers are added up from the chord list. The compiler finds each string and fret on the instrument. Which way across the strings is down follows from the hand that strums, for whom the guitar is strung.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `ensemble-guitar-strum` and `ensemble-guitar-fingerpick` ask for the beats in order and for an index finger at the fifth fret when the second chord sounds. The first also asks for a stroke that goes down at least 60 mm over the second beat, the second for the index finger down on the strings when its eighth sounds. `ensemble-guitar-strap` asks a standing player with the guitar before the hips for the same finger, for a strumming hand that goes over the strings and back once in each of four beats, and for a standing end. `ensemble-guitar-left` asks the same stroke and the same chord of the other hands on a guitar strung for the left one, with its highest string lowest. The tests beside the file ask when the fingers of a chord land and leave, for the way of the strum with either hand and for a silent stroke above the strings.

- satisfied: true

# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.playDrumKit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` carries each stick through a raised place and a touch for every stroke, `Foot.plant` keeps both feet on the live pedals, `Mechanism.drive` moves the plates, and `Groove.over` moves the head and the shoulders.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The groove, the height of each stick, the travel of the pedals, the tempo, the bars and the moves are the author's; `GROOVES` and `MOVES` are exported tables. The template walks the parts of the music in order and finds each in the bar, so nothing is sorted. The stroke on the seam to the next passage is played, and the one on the opening instant belongs to the passage before. A hi-hat no part of the bar closes is held shut from the first instant of the music to the last. A stick lands on any site of the kit.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `ensemble-drums-rock` asks for the crash on the first beat, for the right stick on the hi-hat and the left one on the snare on their beats, for the stroke on the seam, for a hi-hat that goes down by the gap of the kit, stays shut and opens at the end, and for forearms and hands that go neither into each other nor into the kit. The tests beside the file ask for the instants of the kick, of both sticks and of the held pedal, and for two rows of one hand in the order of the bar.

- satisfied: true

# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.playWindInstrument

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` holds the mouthpiece at the mouth in the axes of the head, `Pose.add` fills and empties the chest for each phrase, `Hand.pressSites` presses valves or keys, and `Groove.over` moves the trunk and with it the bell.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The phrases, the fingering, the keys, the press, the tempo and the intensity are parameters. `INTENSITIES` is an exported table, and `facing` replaces the usual slant of the instrument. The beats of the phrases are added up. Each finger presses the site of its own key, and `keys` replaces those of the instrument.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `ensemble-wind-flute`, `ensemble-wind-saxophone` and `ensemble-wind-trumpet` ask for the phrases in order, for the mouthpiece on the mouth through both, for an instrument that keeps its place to the head all the while, and for the index and the middle finger on their keys when these are down. The saxophone and the trumpet ask for a front that rises at least 20 mm into the first beat of the second bar. The tests beside the file ask for the breath before each phrase, for the valves in order, and for the keys of a flute, its own and an author's.

- satisfied: true

# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.playCello

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `drawAcross` draws the bow once for each note, `Hand.pressSites` stops the string, `Pose.add` rocks the forearm for a vibrato, `Contact.hold` states the knees and the chest on the body, and `Groove.over` leans the trunk.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The notes, the stroke of the bow, the hand that bows, the rock of the forearm, the tempo and the moves are parameters. A stop is a finger of the exported table `POSITIONS` or any semitone with a finger of the author's. The start of a note is the sum of the beats before it. The elbow's height follows the plane of the bow in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `ensemble-cello` and `ensemble-cello-frog` ask for three notes in order, for the right hand on the frog through all of them and for a bow that goes at least 0.35 m in the first. The second bows from the very frog over the middle of the string and asks for the end of the hair on the string's own site as each down-bow starts and as the up-bow ends. The tests beside the file ask for the fret and the time of a stopped note, the turn of the bow, the lift of the last one, the number of rocks and a cellist who bows with the left hand.

- satisfied: true

# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.singWithMicrophone

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` holds the microphone before the lips in the axes of the head and another carries the free palm, or two `Grip.on` hold a stand and tip it over its kept foot. `Pose.add` and `Trunk.lean` go with each passage through `besides`, an expression of keys goes from the face of a passage to that of the next, and `Speech.speak` says the words. With words, the mouth has rows of its own over the passages without them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The passages, the style, the seconds between them and the tilt are parameters, and `SINGING` is an exported table of distances and degrees. The rest of a passage after its change is declared as a split. A stand that tips in the first passage is taken halfway through the first change, and one that is tipped in the last is upright halfway through the release; both halves are stated at `tilt`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `ensemble-sing-handheld` asks for a microphone some centimetres from the mouth and farther away at full voice. `ensemble-sing-stand-quiet-first`, `-belt-first` and `-words` ask for both hands on the stand, for a head that comes 0.15 m nearer at full voice and is back at the end, for a foot that stays, for the brows of the style, and for its open mouth where no words move it. The tests beside the file ask for both distances, for the instants of the tilt in either order, and for the regions and the instants of the rows of faces with words between.

- satisfied: true

# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.djTurntableMix

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Mechanism.drive` moves each joint of the console in one row of keys, `Grip.on` keeps the hands on the controls, `Reach.arm` cups the ear or raises the arm, `besides` leans the trunk and turns the head, and `Groove.over` bounces with the beat.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stages, their bars, the tempo, all travels and all poses are parameters. `DJ_TRAVELS`, `DJ_POSES` and `MOVES` are exported tables, and an author's own record of hands, joints and body can stand in for any named stage on any console. The template counts beats and puts the keys of a joint in one row. The way of a knob under the hand is the compiler's.

The headphones round the neck go to the ear by their own pad and back to where they hung, seen from the neck. The degrees of `DJ_POSES.ear` only bow the head to the hand; the hand and the cup follow the ear wherever it is.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `ensemble-dj-mix` asks for the four stages in order, for a hand on the record while cueing, for one on the crossfader while scratching, for a fader that goes up under the right hand in the build and is back on the drop, and for a palm above its shoulder on the drop. `ensemble-dj-headphones` asks for the left pad on the ear from the third beat, away from it before and after, and for a pair that hangs still round the neck at the end. `ensemble-dj-own-stage` asks for an author's hand on a middle knob and for a raised palm. The tests beside the file ask that every control is home before the next stage, for the cup at the ear or the bare hand there, and for the instants of an own stage beside a named one.

- satisfied: true
