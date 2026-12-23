# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.hammerTurn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` lists the heel pivot, the ball pivot and the free sole's plant of every turn. Arm reaches hold both hands ahead of the breastbone, and a carried implement adds a carry, a second grip and a launch that inherits the hand's motion.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

By a number of turns, every mark is a frame over the feet as they stand at the entry: the ball turned about the heel, the heel turned about that ball, and the free sole kept beside the heel. No length of a body and no place in the world is stored. The angles of the two pivots, the knees and the lean, the hands in shares of the arm and the pace are authored form for every body. Turns laid out part by part keep the author's marks, postures and seconds. The turning body between the marks and the speed of the released hammer are the compiler's.

The way the hammer's wire points is declared by the palms, because no grip lets a held thing swing by its own weight and speed. Repair: when the engine has that grip, leave the wire's direction to it.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`sport-hammer-turn` makes two turns on the left foot, `sport-hammer-turn-right` one on the right and `sport-hammer-throw` three with a men's hammer that is let go. They ask for the parts in order, a ball that ends where 156 degrees about the heel take it and a heel where the other 204 about that ball take it, a chest that turns toward the pivot foot, shoulders that go round once for every turn, feet that land on their own sides again, a way backward across the circle and a standing end. The thrown hammer is in both hands on the last turn, in none at the end, and leaves upward faster than 4 metres a second.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.fosburyFlop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A one-foot takeoff, a rotated flight, a clearance from the bar and a cushioned landing on the back share three phases. A run may lead into it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Push, launch velocity, twist, arch and the mat's give are given, and the quarter turn backwards is part of the skill's definition. The flight's length, the arc and the gap over the bar are the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `sport-high-jump` asks for flight before touchdown, hips that travel between them and a mat that moves under the landing. It refuses until bar, mat and arch are supplied. The clearance over the bar is declared to the compiler and is not measured by the case.

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.implementHit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One weapon strike with the held implement, the other hand's grip, two trunk turns and a custody strike on the ball make a drive, a hit or a putt. The putt leaves the turns out.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Contact frame, speeds, follow and turn degrees are given, and the later phases are declared splits of the author's own seconds. The template turns the face's frame to the side a strike expects, and the swing's path is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `sport-golf-drive` and `sport-golf-putt` check that the ball stays until `impact` and travels afterwards. The baseball hit has no case, and the second hand on its grip is not asked.

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.parkourVault

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The crossing's clock and support come whole from `Crossing.prepareVault`, and the template names the standing exit.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The obstacle, the bearing hand, the depths, the clearance and the landing pass through. The way of the body over the top is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `sport-step-vault` asks for palm, step, through landing and stand in order, the left hand open on the top at the step, hips moved at least 0.6 m and a standing end. It refuses until bench and vault are supplied.

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.athletics

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` puts the feet on the pedals and the hands behind the line, and the drive lifts the hands, the rear foot and the front foot in that order. A sprint follows it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Postures and seconds are the author's. The set's joint angles, its distance behind the line and the places of the pedals without a block prop are constants of cited sprint studies written in the template, given as angles, ranges and leg shares. The compiler solves the body that meets them.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `sport-sprint-start` asks for the marks, the set, the gun, the release, the rear and the front exit in order, both hands down at the set and up at the exit, raised hips in the set and hips that drive forward. It refuses until line, landmarks and postures are supplied. The case `sport-relay-pass` starts its runner with it.

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.ballSport

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A planted `Base.support` with five posture beats, arm reaches, turns of the trunk for the one-handed throws and hits, and a launch or a strike of the ball make every named skill. Four kinds are calls of the court template. It ends standing, so another skill or a run can follow.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A named skill places the hands by directions from the shoulders and shares of the performer's own arm, and bends the knees, leans and turns by angles. They are authored form and hold for every body. A ball between the palms spreads them by its own radius. A throw-in without a flight time is aimed at the 30 degree elevation of a cited study. The legs, the balance, the arms and the launch speed are the compiler's. Beats and arms of the author's own pass through.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The `sport-ball-*` cases play every named skill, the one-handed ones with either hand. They ask for the instants in order, soles that stay, a standing end and what the name says: hands over the head for the hits, the block, the set and the shot, one platform that lifts for the dig, a palm that pushes down once for every bounce, hands behind the head and then over it for the throw-in. The held balls must be gone and at their mark a stated time later, and a throw-in without a stated flight must let its ball go. `sport-ball-authored` plays beats and arms of the author's own.

No case strikes a real ball in a serve or a spike. Unproven: the cases are written, not run. The release angle of a throw-in without a flight time is not measured. Repair: add the struck ball and the angle, and run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.kickBall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One weapon strike with the instep and one custody strike on the ball share the stroke, through the private `ballContact` form that the header and the forehand use too.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Contact speed, follow, backswing, recovery and the ball's speed and line are given. So are the downswing's seconds and the direction through the ball, for which `INSTEP_KICK` holds a cited time and authored directions. The windup and the knee's pole are shares of the body that belong to the skill. The leg itself is solved by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `sport-kick-ball` asks for the five instants in order, a ball that stays until the stroke and a ball that travels after it. It refuses until ball and delivery are supplied. The planted foot is not asked.

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.header

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The forehead strikes through the same ball contact as the kick, over the entered stance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The second of the impact, the recovery and the outgoing speed and lift are given. How neck and trunk bring the forehead to the ball is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `sport-header` asks for ready, stroke and relax in order, a still ball until the stroke, a ball that travels after it and a standing end. It refuses until the football is supplied. Planted feet are not asked.

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.forehand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The held racket's face strikes through the shared ball contact, and the ball is struck in the name of the racket hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Impact second, contact speed, follow and recovery are given. The seconds of the swing before and after the ball are an input, with a cited tennis study's in `FOREHAND_SWING`, and the first is declared as a split of the impact second. The arm's swing is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `sport-forehand` asks for five instants in order, a still ball until the stroke and a ball that travels after it. It refuses until ball and racket are supplied. The racket's face at the contact is not asked.

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.chestTrap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A trunk lean brings the chest to the point and a custody strike with zero restitution takes the ball's speed. A thigh trap can receive the falling ball next.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Point, impact and recovery are given. The angle of the lean follows from the point, and the compiler finds it.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `sport-chest-trap` asks for a ball that hangs until `trap` and falls afterwards, and for soles that do not slip. It refuses until the football is supplied.

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.thighTrap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` stands on the other sole while five posture beats raise and lower the leg, and a custody strike on the thigh takes the ball's speed.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Beats, postures and the share along the thigh are given. The free foot returns to its own footprint by a site target, and the balance on one leg is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `sport-thigh-trap` drops the ball from a chest trap and asks for both traps in order, a raised right foot at the second, a left sole that does not slip and a standing end. It refuses until the football is supplied.

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.goalkeeperDive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A takeoff, a rotated flight onto the side and a slide make the dive, through the private `groundArrival` form that the tackle shares.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Push, velocity, friction and settling are given. The quarter turn about the forward axis defines the skill, and the flight's length and the slide's distance are the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `sport-keeper-dive-left` and `sport-keeper-dive-right` check flight before touchdown, hips at least 0.3 m lower and at least 0.3 m away at the touchdown. Which side lies on the ground is not asked.

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.slidingTackle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same takeoff, flight and slide arrive on a hip instead of a side.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Side, lean, push, velocity, friction and settling are given, and the sign of the lean follows the side. The pitch that brings the hip down first is found by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `sport-sliding-tackle` checks flight before touchdown, hips at least 0.3 m lower and hips that still slide after the touchdown. The leading leg and the ball are not asked.

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.racket

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An address, a split step and a stroke each stand on their own `Base.support`, with a moved implement, a carry or one arm reach beside it. A named stroke adds a bow, two turns of the trunk and, with a ball, a custody strike of the strings. It ends standing, so the next stroke or a run can follow, and the drive and the putt follow the address.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A named stroke places the hand in arm lengths from its own shoulder, turns the racket by the directions of its head and strings, and steps in leg lengths. These places, the trunk angles, the knee angles and the seconds are authored form of the stroke and hold for every body. The racket's own length and the place of its strings come from its sites. The arm, the balance and the speed are the compiler's. An address, a split step and a stroke with the author's marks take their marks, postures and phases from the author.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Eighteen `sport-racket-*` cases, each stroke with either hand, hold the racket of the sport from the first second. They ask for the five instants in order, a grip that stays in the hand, strings that go ahead through the ball, and what makes the stroke the one its name says: a racket behind the back and then a straight arm overhead for the serve and the clear, the ball beside, across or low before the body for the others, the back of the hand first in the backhand, the lunge's step and knee. They end standing. `sport-racket-readyPosition` and `sport-racket-splitStep` play the other two forms. No case strikes a ball or plays marks of the author's own.

The swing rests at the back, at the ball and at the end, because a reach refuses one path through several marks today. Repair: replace the three goals by one `course` stage when the engine carries it, and add a case with a ball in the way of each stroke.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.relayPass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One live arm reach plays over the entered run, with an optional zone and a transfer of the baton to the partner's hand. The same template declares both runners by their role.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The meeting second, the palm's place, the hold and the partner are given. When no approach is written, its length comes from the performer's transport style. The arm that reaches the moving palm is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `sport-relay-pass` checks reach, pass and back of the outgoing runner in order and the incoming fist in the outgoing palm at the pass. The transfer of a real baton and the zone have no case.

# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.baseball

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A crouch and two arm reaches make the catcher and the fielder, a real ground ball goes to `Throwing.fieldGrounder`, and the batting stance is the racket's address.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Glove place, throwing side and seconds are given. The knee and trunk angles of the two crouches are constants of cited studies written in the template, and the compiler solves the legs and arms that keep them.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `sport-baseball-catcherCrouch` and `sport-baseball-groundBall` ask for set, ready and relax in order, hips at least 0.2 m lower at `ready` and a standing end, and refuse until side and set time are supplied. The glove's place and the batting stance are not asked.
