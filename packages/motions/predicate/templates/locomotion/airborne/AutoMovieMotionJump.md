# src/templates/locomotion/airborne/AutoMovieMotionJump.ts#AutoMovieMotionJump.jump

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The free leg’s hip and knee angles previously admitted only literals. `src/internal/whole-body/limbsBent.ts` keeps each staging number under its flexion coordinate, and `bendsOf.ts` emits the two independent values on the free side at `air`. The one-foot and kicking cases still need distinct draws for these angles, with unchanged support timing and a kick that delays the landing approach of only its own side.

A copied start with a drawn offset could place the two soles at different reference times. With no explicit stand, both soles and the pose references now name `@Passage/begin` for every form of start. The course binds that moment to the supplied start once. For an explicit stand, `src/internal/statement/sharedMoment.ts` binds each varying component under `@Passage/stand` and preserves fixed references.

`@Passage/step` supplies one step advance for the passing sole, bearing foot, low pose and all later destinations. `@Passage/ahead` adds a separate advance for the landing, absorption and final stand. `sized.place` passes these sums, the passing height and the individual hip and chest offsets to the reader as shares of the same rest span. `sized.of` uses `AutoMovieMotionFrame.on` for the two span endpoints. `levelAt` takes the initial body attitude through `held`. `foothold` and `src/internal/statement/gone.ts` use `facing`, `held` and `beside` to carry the sole along those axes. Equal distributions on the two advances remain distinct. Motions still needs the one-foot case with varied spatial shares, a separately varied start and two successive occurrences.

`jump` gives one ordered beat list to `Passage.course`. Without a step both feet bear from `begin`, and `low` sets out at `still`. With a step, `loads` places the mass over the free sole, `passes` raises the other foot and `plants` places 0.55 of the mass over the free toe pads and 0.45 over the planted sole. The free heel releases at `plants`, the free toes and bearing heels at `low`, and the bearing toes at `takeoff`. Initial balance ends at `loads` or, without a step, at `low`.

`src/internal/whole-body/standsOn.ts` and `limbsOf.ts` express the low and absorbed hips and chest relative to the stand at `stood` or the supplied start. `sum` declares the step advance plus `ahead` in leg lengths. `foothold.ts` places both soles there from `land` onward. A kicking side sets out for the landing at `air` instead of `takeoff`. The stepped free leg takes its stated hip and knee bends at `air`. Optional whole turns run about world up from `takeoff` to `land` with 12° bounds about each axis. The absorbed pose sets out at `land`, then `stood` restores the hips and balance. `end` coincides with that beat.

`AutoMovieMotionJump.test.ts` reads which parts bear at each beat off both feet and one, the free leg's bend, a declared turn and when a kicking foot sets out. It plays both kinds of jump, a kick, a jump cut by `until` and a `flight` varied through `checkVaried` (both seeds, fresh replay, two table rows).

Earlier CI ran 16 cases in the cited Motions test file. 8 passed and 8 failed. The varied flight, both kicks, the single-foot takeoff and all four cuts during approach or push failed. All eight failures included support errors. Six also exceeded acceleration limits.

`AutoMovieMotionJump.test.ts` now plays each choice of free foot and a full turn, accumulates signed heading changes during flight and checks upward departure and downward arrival. The join checks include the rate on each side of takeoff, flight midpoint and landing. Earlier CI failed eight jump cases, including both cut horizons. Motions and Kinematics still need to resolve the flight and cut failures, verify the new cases and pass the full suite.

With a step, the bearing side is declared as the opposite of `free`. Without a step both sides bear. The one-foot and two-foot cases in `AutoMovieMotionJump.test.ts` distinguish the contacts, airborne bends and step moments.

Both cut horizons now compare the reported root velocity with one-sided travel at 0.6 s and check that no contact of the jump survives on the right. Jump failures were reported in earlier CI. No conclusion about cancelled travel follows from the declaration alone.

Two half durations could draw two different values per occurrence. `Jump.jump` now requests the whole `flight` once from `takeoff` in `Passage.course`. The `air` beat references the midpoint of that interval. `AutoMovieMotionJump.test.ts` checks the order bound at landing, both draw modes and the compiled midpoint even after the long cut. `jumpWay.ts` and `hopping.ts` now take declared crouches and durations. The staged cheers measure rise independently, and `courtCases.ts` times the catch at `goes/air` against an incoming ball due at 1.3 s. The changed clock, its consumers and the earlier support failures remain unverified.

For the final comparison use the rest hip-to-sole length used by the declaration. Compare landing displacement in the original stance frame and leg length change within 0.5% of that length. Compare full orientation including twist within 0.5° of the reference motion. The authored turn bounds do not establish approximation accuracy. Check signed winding, airborne support, contact transitions, kick timing and velocities separately. The cut on `way` must preserve planned times without reinstating later footholds. Motions still needs same-revision playback and independent review across the staged consumers.

- satisfied: false
