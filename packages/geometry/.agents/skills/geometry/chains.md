# Chains

Kinematics and physics services call these solvers and keep no second copy.

## Closed forms

For segment lengths $u,l>0$, clamp the requested distance to $d\in[\,|u-l|,\ u+l\,]$. A hinged chain measures the turn between the two forward segment directions. A two-bone triangle measures the interior angle at the joint, from the ray back to the root to the ray toward the tip. Measure lift from the root-to-target direction to the upper segment. For $d>0$ the law of cosines gives

```math
\cos\theta_\text{turn}=\frac{d^2-u^2-l^2}{2ul},\qquad
\theta_\text{interior}=\pi-\theta_\text{turn},\qquad
\cos\theta_\text{lift}=\frac{u^2+d^2-l^2}{2ud}.
```

At full extension the turn is $0$ and the interior angle is $180^\circ$. At the inner reach limit the turn is $\pi$ and the interior angle is $0^\circ$. Convert units before taking the supplement. The hinge branch determines the sign of the turn after solving for its magnitude. If the target coincides with the root there is no target direction. Resolve that freedom from the reference pose or report it as undetermined. Equal lengths then give $d=0$, so skip the lift quotient.

Return the clamp and the original reach error with the pose, apart from any joint limit that changes it. A search discards a candidate on that reported error. A clamped pose alone cannot certify contact.

Validate segment lengths when preparing the solver and the reach at each call. Prepare per chain everything that does not depend on the target.

## Joint ranges

Give each joint constraint one reader. A range that depends on another angle, such as a rotation ceiling that rises with flexion, is read from that owner by every clamp, projection, score and validation. A second copy of the rule drifts.
