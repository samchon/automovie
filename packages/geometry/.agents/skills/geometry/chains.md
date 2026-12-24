# Chains

## Closed forms

For segment lengths $u,l>0$, clamp the requested distance to $d\in[\,|u-l|,\ u+l\,]$. A hinged chain measures the turn between the two forward segment directions. A two-bone triangle measures the interior angle at the joint, from the ray back to the root to the ray toward the tip. Measure lift from the root-to-target direction to the upper segment. For $d>0$ the law of cosines gives

```math
\cos\theta_\text{turn}=\frac{d^2-u^2-l^2}{2ul},\qquad
\theta_\text{interior}=\pi-\theta_\text{turn},\qquad
\cos\theta_\text{lift}=\frac{u^2+d^2-l^2}{2ud}.
```

At full extension the turn is $0$ and the interior angle is $180^\circ$. At the inner reach limit the turn is $\pi$ and the interior angle is $0^\circ$. Convert units before taking the supplement. The hinge branch determines the sign of the turn after solving for its magnitude. If the target coincides with the root there is no target direction. Resolve that freedom from the reference pose or report it as undetermined. Equal lengths then give $d=0$, so skip the lift quotient.

Return the original reach error with the clamped pose, apart from any joint limit that changes it, so a search can discard the candidate on it. A clamped pose alone cannot certify contact.

Check that each segment length is positive when preparing the solver, and that the reach is non-negative at each call.

## Joint ranges

Give each joint constraint one reader. When a range depends on another angle, such as a twist limit that changes with the bend, declare the dependence in the constraint. Every clamp, projection, score and validation then calls that reader for any joint. A second copy of the rule drifts.
