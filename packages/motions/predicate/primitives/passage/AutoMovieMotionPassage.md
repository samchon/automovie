# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.steps

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a body that goes on ends which take turns. The result is one group with a public `cycle` named `pass`, whose members are the authored ends with their `phase` and `symmetries`. The author gives the period, the number of passes, the shift per pass, every contact with its shares, and the optional limb values. The compiler resolves when each share falls, how an end travels between contacts and what the body does over them.

Each contact becomes a public `relation` through `joined` (`src/internal/statement/joined.ts`), which copies `hold`, `load`, `friction`, `cord` and the edges without reading them. `shareOf` turns a share into a `between` reference on the edges of `pass`. It compares a share with the literals 0 and 1 only to name the edge itself. A hanging end refers to the release of its last contact with `edge(..., "end", -1)`, so no helper looks for the next departure. `loads` is the offset of the cycle's `from`, `end` follows `edge("way/pass", "end")`, and `carrier`, `rests` and `balanced` refer to `begin`, `arrives` or `end`.

`sharedMoment` and `clockNumber` only name a deferred number so that two statements read one draw. Literals, tables and keyed draws pass through. `arrives` has no effect when neither a carrier nor `rests` is stated, because nothing then refers to it. The one fixed value is the half turn of `facing`, which states that both sites look at each other.

`Walk`, `Legs`, `Carrying`, `Social` and `PropActs` call this public function. The cases in `AutoMovieMotionPassage.test.ts` and `AutoMovieMotionPassage.manner.test.ts` have not run on this revision. One of them states the handoff of the carrier to `rests` at a drawn `arrives`, and another the separate names of two draws that count from one instant in `beside`. Independent review is outstanding.

- satisfied: true

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.repeat

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares parts that go through stated positions in every pass of one public `cycle`. Each position names the moment at which it is reached and, with `until`, the one at which it is left. Both are instants in the member. The next approach starts from the instant at which the position before was left, and the first one from that of the pass before.

`taken` in the same file maps the root and the named frames through `settled`, targets through `wished`, joint wishes through `valued` and limb values to public `base` keys. `touchesOf` maps the contacts. All shares, their total `of`, the `overlap` and the period are authored. They reach a `between` reference or an approach unchanged, and the total stays with a share of zero so that the compiler can still report an invalid one. Only the end of a contact or of a balance may pass the border of the cycle. The helper marks that permission and never works out the pass.

`numbered` adds one alias instant for each position and pass, by listing indices up to `count`. An alias refers to the position with `pass` and adds no motion. Two aliases that spell the same id stay in the result, and the compiler reports them.

`Exercise`, `Workout`, `Aquatic`, `Sign`, `Dance` and `Stance.tap` call `repeat` directly. `AutoMovieMotionPassage.repeat.test.ts` compares the numbered and the unnumbered form, the scope of `overlap` with a draw of its own for each of two members, and the clocks of touches and balance. It has not run on this revision, and the fresh review of the consumers is open.

- satisfied: true

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.jump

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares what bears a body before and after a flight, its pose when lowest and in the air, the three durations and any whole turns. `low` counts from `begin`, `leave` from `low` and `land` from `leave` through `comes`, which states a preferred duration or ties the instant to an authored reference. `air` is a `between` reference from `leave` to `land` at the authored `share`.

The contacts of `leaves` end at `leave`. Those of `lands` begin at `land` and approach from `leave`. The local `turned` puts the frame, axis, count and held turns into a frame goal at `land`. `stood` emits the bases and wishes of both poses with the authored numbers. The function holds no weight, height, speed or trajectory. Height and speed at takeoff are for the compiler to find from the flight time and gravity.

With `lasts: null` no `end` is declared and the landing contacts stay open. Empty `leaves` or `lands` state no contact and leave the bearing to other statements, as the type says. `Social` calls this primitive. The `Jump` template declares its flight through `course`.

A defect stays open in the engine that resolves this declaration. Earlier CI failed the unsupported turns in both directions on fixed and preferred clocks, and the case that combines pose and turn, with missed trunk support and a missed knee acceleration. Kinematics owns those limits. The later assertions of `checkTurn` and the split landing in `AutoMovieMotionPassage.test.ts` have no result, and independent review is outstanding.

- satisfied: true

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.course

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares one pass through named beats on contacts that come and go. The author names the beats, their durations and poses, the contacts with the beats between which they last, the spans of balance and any turns. The compiler finds the clock and the way between the beats.

`comes` declares each beat from the one before. With `after` the duration counts from the named beat, and an added bound keeps the order with the preceding beat. The list `boundaries` holds references by name, not times. A string in `from`, `to`, `sets` or `turns.from` is passed to `at`, so an unknown name reaches the compiler as an unresolved reference. An instant beside the act passes through `sharedMoment`, which names a deferred offset by its field.

Contacts pass through `joined`, balance through `measured` with the public support measure, poses through `based` and `posed`, joint wishes through `valued` and turns through `turned`. `based` states a key before a beat as a declared `sum` with the factor -1. `sets` becomes the start of the approach with `omitAtArrival`, so the compiler decides whether the two instants coincide. A null `sets` states no start.

A beat may name `ends` that are at a target then, such as a foot that lands as the act is over. Each becomes one frame goal through `wished`, with the approach that the target states. The `sets` of the beat does not reach them, so the function invents no departure for an end that states none.

All locomotion templates but `Legs` build on this function, and so do `Fight`, `Striking`, `Throwing`, `Mount`, `Bow`, `Reaction` and `Dance`. `AutoMovieMotionAnimal.does` gives its last landings as `ends`. The cases in `AutoMovieMotionPassage.test.ts` cover `ends` beside the `sets` of their beat, the contact order, both signs of a free spin, the split that cannot be reached, and a first beat that a literal or a table gives no time. They and the consumer suites have not run on this revision, and nobody has reviewed the change independently.

- satisfied: true

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.turn

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a body that turns on the ends that bear it. The pivots are relations from `begin` to `end`, `faces` is one frame goal at `arrival`, and the bodies in `balanced` get the public support measure. `arrival` counts from `begin` by the authored duration, and `end` is at `arrival`. How the joints share the turn is left to the compiler.

The builder used to write an open `turnY` over whatever a pivot's `hold` stated there. A pivot held about its normal lost that request without a finding. The open direction now stands before the authored `hold`, so it applies only where `turnY` is absent. A held or bounded `turnY` reaches the relation, and a facing that conflicts with it is the compiler's to report. The type documents both cases. Without a `hold` nothing is added, and the turns that the two sites state count.

Every caller was read for this change. `Carrying` and `Social` forward the pivots of their author. The staged cases in `pivotsTo.ts` and `carryingCases.ts` give an empty `hold`, and the suites state only `turnX` and `turnZ` or no hold at all. None of them states `turnY`, so their declarations are the same as before.

`approach` starts at `begin` unless the author gives another start. `settled` states an unstated axis of `faces` as open. One turn case in `AutoMovieMotionPassage.test.ts` holds `turnY` on a pivot and expects the compiler to report the missed facing, and expects the turn where it is left out. The turn cases have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.ride

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a body joined to something that carries it. The author names each pair of sites, the bodies kept in balance, the seated pose, the time of mounting and the stay, and may give the way of the carrier. That the rider follows is a result of the relations, which the compiler solves.

The whole act comes from `supported` (`src/internal/statement/supported.ts`), which `Contact.bear` shares. It names `contact` and `end` through `meets`, emits one relation for each seat, copies the carrier into a public `path` and emits the pose through `stood`. When `arrives` is stated, every seat approaches from `begin`. Without it `contact` equals `begin` and no approach is stated.

The base interval of the pose comes from `leading`. A literal zero or an absent arrival starts it at `contact`. For a deferred arrival it carries `atCoincidence`, so the compiler picks the stay if both ends fall together. That comparison with a literal chooses between two spellings of one declaration and evaluates nothing.

`PropActs` calls this primitive, and so do the staged cases in `ridingCases.ts` and `pushedCases.ts`. `AutoMovieMotionPassage.manner.test.ts` varies the length of the ride and the time of mounting, `AutoMovieMotionContact.test.ts` compares the shared emission, and `AutoMovieMotionPassage.test.ts` plays a coincident mounting with a shifted pose at an absent, a literal and a derived zero. None has run on this revision, and independent review is outstanding.

- satisfied: true
