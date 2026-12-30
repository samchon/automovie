# src/templates/activity/sport/AutoMovieMotionSport.ts#AutoMovieMotionSport.implementHit

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionSport.ts` starts an optional `Passage.course` and a public `Striking.blow` at `begin`. The course keeps its `goes` name. The blow selects `Strike.strike` or the gripped `Strike.swing`. The hit’s `contact` starts `Strike.send` for `struck`. A destination supplies the additional `arrival` alias. A supplied departure velocity needs no destination. The blow’s `finish` starts the returns. Its `end` supplies the enclosing end. The caller’s `speed` constrains approach independently of the outgoing motion and `null` leaves that speed open. A cut applies to the send, raises and returns, with the strike’s own grip and approach rules preserved. `@Sport/cut` binds a variable interruption for both the hit and the group containing the send. Their common cut leaves the support course on its own clock.

`AutoMovieMotionSport.test.ts` plays `leaves` of place and speed, bare and held implements, a `goes` course and `raises` ends. Its supported case states bearings, balance, a root, a named end, a free goal, `hold` and `approach`, reads that they are met and that the approach changes the path to the same landing. `AutoMovieMotionFlying.manner.test.ts` varies the beats of a hit through `checkVaried` (both seeds, fresh replay, two table rows) and reads the lying ball, its arrival and the returned end.

`velocityAt` measures the bare end approaching at 2 m/s and slowing to the ball's speed after contact. The held bat slows while the ball leaves at 1.5 m/s. The arm keeps the grip through `finish`. The bat then falls with a stated release and stays held with `holds` null. All seven Sport and Flying manner cases previously passed.

The earlier results do not cover the shared tip and target in `AutoMovieMotionStrike.ts`. Motions must compare displacement relative to each implement’s length, full rotation and outgoing speed across contact, including a cut in the follow-through. Only a destination may emit the separate arrival.

For the final tip path use the grip-to-tip length measured on the undeformed implement, or the striking limb’s reach for a bare hit. The common-frame displacement and absolute reach error each have a 0.5% limit. The full orientation difference must be at most 0.5°. Check the outgoing object’s speed and any destination event separately.

`implementHit` aliases the public `hits/turn`, `hits/contact`, `hits/finish` and `hits/end` of `Striking.blow`. The `sends` child of `SportWay` starts at `@Sport/contact`. Motions still needs an airborne blow at `goes/high` and a held implement with an interrupted return checked through those public moments.

- satisfied: false
