# Chains

## Closed forms

For segment lengths $u,l>0$, clamp the requested distance to $d\in[\,|u-l|,\ u+l\,]$. A hinged chain measures the turn between the two forward segment directions. A two-bone triangle measures the interior angle at the joint, from the ray back to the root to the ray toward the tip. Measure lift from the root-to-target direction to the upper segment. For $d>0$ the law of cosines gives

```math
\cos\theta_\text{turn}=\frac{d^2-u^2-l^2}{2ul},\qquad
\theta_\text{interior}=\pi-\theta_\text{turn},\qquad
\cos\theta_\text{lift}=\frac{u^2+d^2-l^2}{2ud}.
```

The hinge branch determines the sign of the turn. If the target coincides with the root there is no target direction. Resolve that freedom from the reference pose or report it as undetermined. Equal lengths then give $d=0$, so skip the lift quotient.

Return the original reach error with the clamped pose, apart from any joint limit that changes it. A clamped pose alone cannot certify contact.

## Joint ranges

Give each joint constraint one reader. When a range depends on another angle, such as a twist limit that changes with the bend, declare the dependence in the constraint. Every clamp, projection, score and validation then calls that reader for any joint. A second copy of the rule drifts.

Read a model at the angle that is asked for, also past a stop, and tell the limit it passes beside the pose.
