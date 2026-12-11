# src/authoring/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.seatPoint

## @evidence contracts/development/common.md#meaningful-documentation

The input seat locates the midpoint of its front edge in world metres. Its orientation and depth place the sitter's socket behind and above the edge. The returned point is expressed in world metres.

## @evidence contracts/development/implementation.md#principled-implementation

The geometry uses the stock seat formulation. It leaves clearance in front of the knee and behind the socket, includes any additional rise for the thigh underside, and rotates the offset with the seat frame.

## @evidence contracts/development/implementation.md#efficient-algorithms

The owner reads the socket and hip rest data and places one point in the seat frame. The operation keeps no data between calls.

# src/authoring/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.support

## @evidence contracts/development/common.md#meaningful-documentation

The keyed support command records the anatomical contacts, their timing and the unsupported flight windows. A fixed sole, palm or grip stays on its material point between posture keys. A pivot binds the heel or ball while the foot turns. An optional relative target keeps a palm, wrist or foot point on a named bone through its window.

## @evidence contracts/development/implementation.md#principled-implementation

At every supported key the preferred shape's contact centroid translates onto the settled sites before fitting. Its orientation and joint configuration seed the same solver from standing, seated and hanging entries. The balance fit and admission read the same lower collider cores for anatomical bearing patches, along with sole outlines and foot pivots. A fixed hand's first admitted attitude defines its wrist target from the canonical hand-local point. The arm fit keeps that target and the body's authored elbow line across the support window. A relative point joins the same fit in its target's live bone frame and contributes no external support. The phase law uses a ballistic arc only between the declared release and landing.

## @evidence contracts/development/implementation.md#efficient-algorithms

The command bounds its fits by the authored postures, support boundaries, swing clearances and ballistic keys. Each bearing bone's collider readers and each fixed hand target are bound during preparation. Playback reads the prepared root, joint and planted-limb curves. A relative limb closes on its prepared point using the target bone's displayed frame.

# src/authoring/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareSwing

## @evidence contracts/development/common.md#meaningful-documentation

The operation binds the stationary hinge and measures the period. The placement stage takes the caller's final clock to produce the draw, passive swing and held contact windows.

## @evidence contracts/development/implementation.md#principled-implementation

The displayed grip sockets must match the entered stationary holds, including offsets on the same bar. The rigid body's mass and hinge inertia determine the elliptic pendulum. A controlled draw uses a minimum-jerk angle about that same axis and joins the pendulum at its turning point with zero rate on both sides.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation projects the body and binds the pendulum once. Placement only admits the existing grip readers over the ending horizon and lays the chosen timing on the bound profile.

# src/authoring/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.IPreparedSwing

## @evidence contracts/development/common.md#meaningful-documentation

The period is seconds for a full there-and-back cycle. `place` supplies the prepared action part for the chosen window.

## @evidence contracts/development/design.md#principled-representation

The period and placement closure come from one matched body and hinge. Placement admits the authored window and the continued availability of those grips.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The template needs only the period to build its clock and the method that returns the part. It reads no inertia or intermediate curves.

# src/authoring/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.swing

## @evidence contracts/development/common.md#meaningful-documentation

The command keeps the stationary bar grips, receives a pre-turned entry or a controlled draw, and reuses its body shape through the pendulum.

## @evidence contracts/development/implementation.md#principled-implementation

It uses the same material hinge, angle profile and placement law as `prepareSwing`. A measured turning point admits direct passive movement. The controlled draw joins that profile at rest.

## @evidence contracts/development/implementation.md#efficient-algorithms

The single-call entry obtains just one fitted pendulum over the named window. Its playback samples only the selected angle and applies one rigid transform about the prepared axis.

# src/authoring/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.sit

## @evidence contracts/development/implementation.md#principled-implementation

The mounted seating law checks the two tread bearings independently before fitting them to the common pelvis. Each failure names its tread and carries the world point of the material observation. The performance reports both failures in left-to-right order.

## @evidence contracts/development/implementation.md#efficient-algorithms

The coupled body fit runs only once both tread bearings are available. The fitted seated key and stirrup travels come from the same material observation and supply the mount track.

# src/authoring/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.slide

## @evidence contracts/development/common.md#meaningful-documentation

The command continues the motion of a grounded body or receives a prepared incoming body as it reaches the floor.

## @evidence contracts/development/implementation.md#principled-implementation

The prepared arrival checks the lowest displayed geometry against the ground and reads the horizontal component of the incoming root motion at the splice. The engine's Coulomb slide gives placement up to the friction stop.

## @evidence contracts/development/implementation.md#efficient-algorithms

The landing prepares the rigid response once. Sampling the response only evaluates the closed form and keeps the landing posture through rest.
