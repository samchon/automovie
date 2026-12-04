# src/motion/IAutoMovieMotionHumanBaseClimbRope.ts#IAutoMovieMotionHumanBaseClimbRope

## @evidence contracts/development/common.md#meaningful-documentation

The signed rise is a nonzero change of station in metres relative to the vertical bar. Descent and translation start with active grips and a foot lock on that same line. The course ends supported on the line.

## @evidence contracts/development/design.md#principled-representation

The `rope` tag identifies the course that uses a named bar and a signed distance. Course preparation checks the orientation, support motion, entry contacts, and available height before fitting stances. A moving prop needs the exact horizontal translation prepared by `Base.ropeTranslation`. The previous action's grip window establishes the active hand contact. Its position and the bearing feet must still fit the displayed bar. The course refuses `feet: false` because it requires a foot lock.

The course refuses a straight inclined bar outside the film's angular refinement of vertical, including an entered pose whose hand sockets and opposing toes align with the bar. For an elevated prop contact, the support solver places the toe joint and aims its sole normal world-down. The rope course gives its free hands a guide clearance waypoint. A straight inclined course with a retained heel hook would require an elevated heel bearing in the guide's material frame and clearance for the released leg and hand along their transfer paths. Georges Hébert illustrates the heel-hook variant in [Practical Guide, climbing inclined ropes and chains](https://methodenaturelle.de/wp-content/uploads/2018/02/Georges-H%C3%A9bert-Practical-Guide-Pilou-and-Gregg-Translation.pdf#page=51).

## @evidence contracts/development/design.md#minimal-and-owned-surface

The line uses the standard site target, and the enclosing climb declares the hands once. The same route goes to the common measurement and placement commands, which fit the same contact course.
